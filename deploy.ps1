$ErrorActionPreference = "Stop"

# --- CONFIGURATION ---
$PROJECT_ID = "ardent-bulwark-448011-i1"
$REGION = "us-central1"

Write-Host "Deploying SITA to GCP Project: $PROJECT_ID in $REGION" -ForegroundColor Cyan

# --- HELPER FUNCTIONS ---

function Get-BackendUrl {
    # Try to find the deployed backend URL
    $url = gcloud run services describe sita-backend --platform managed --region $REGION --format 'value(status.url)' 2>$null
    return $url
}

function Prepare-Agent {
    param (
        [string]$AgentName,
        [string]$SourceDir,
        [bool]$IsRootFile = $false
    )

    $BuildDir = "build\$AgentName"
    if (Test-Path $BuildDir) { Remove-Item $BuildDir -Recurse -Force }
    New-Item -ItemType Directory -Path $BuildDir -Force | Out-Null

    Write-Host "  -> Preparing build context for $AgentName in $BuildDir..." -ForegroundColor Gray

    # 1. Copy Shared Dependencies
    Copy-Item "requirements.txt" -Destination $BuildDir
    Copy-Item "schemas.py" -Destination $BuildDir
    Copy-Item "prompts.py" -Destination $BuildDir
    Copy-Item "gemini_wrapper.py" -Destination $BuildDir
    if (Test-Path "config.py") { Copy-Item "config.py" -Destination $BuildDir }

    
    if ($IsRootFile) {
        # Special case: agent_analyzer.py is a single file in root
        Copy-Item "$SourceDir" -Destination "$BuildDir\app.py"
    } else {
        # Standard case: Agent is a directory
        Copy-Item "$SourceDir\*" -Destination $BuildDir -Recurse
    }

    # 3. Create Dockerfile
    $DockerfileContent = @"
FROM python:3.9-slim
WORKDIR /app

# Upgrade pip
RUN pip install --no-cache-dir --upgrade pip

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Environment variables
ENV PORT=8080
ENV PYTHONUNBUFFERED=1

# Run the application
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
"@
    Set-Content -Path "$BuildDir\Dockerfile" -Value $DockerfileContent
}

# --- 1. DEPLOY BACKEND ---
Write-Host "[1/3] Deploying Backend..." -ForegroundColor Yellow
gcloud run deploy sita-backend `
    --source ./sita-backend `
    --platform managed `
    --region $REGION `
    --allow-unauthenticated `
    --quiet

$BACKEND_URL = Get-BackendUrl
if (-not $BACKEND_URL) {
    Write-Error "Failed to retrieve Backend URL"
}
Write-Host "Backend deployed at: $BACKEND_URL" -ForegroundColor Green

# --- 2. DEPLOY AGENTS ---
Write-Host "[2/3] Deploying Agents..." -ForegroundColor Yellow

# Define agents: Name -> Source Path. 
# Note: 'sita-analyzer' comes from 'agent_analyzer.py' (renamed to app.py in build)
# Note: 'sita-attack-chain' uses 'attack_chain' folder
$Agents = @{
    "sita-analyzer"     = "agent_analyzer.py";
    "sita-collector"    = "collector";
    "sita-triage"       = "triage";
    "sita-remediation"  = "remediation";
    "sita-reporter"     = "reporter";
    "sita-orchestrator" = "orchestrator";
    "sita-attack-chain" = "attack_chain"; 
    "sita-prediction"   = "prediction";
    "sita-alerting"     = "alerting";
    "sita-learning"     = "learning"
}

# Create build directory if it doesn't exist
if (-not (Test-Path "build")) { New-Item -ItemType Directory -Path "build" | Out-Null }
# -------------------------------------------------------------------------
# 8. Deploy Mentor Agent
# -------------------------------------------------------------------------
Write-Host "Deploying sita-mentor to Cloud Run..." -ForegroundColor Cyan
Prepare-Agent -AgentName "mentor" -SourceDir "mentor"
$MentorImage = "gcr.io/$PROJECT_ID/sita-mentor"
gcloud builds submit "build\mentor" --tag $MentorImage --quiet

gcloud run deploy sita-mentor `
    --image $MentorImage `
    --platform managed `
    --region $REGION `
    --allow-unauthenticated `
    --set-env-vars "GOOGLE_API_KEY=AIzaSyBWLei-dXfK2PaJSw-vjdJnYHUe73MoJwg" `
    --quiet
$MentorUrl = (gcloud run services describe sita-mentor --platform managed --region $REGION --format 'value(status.url)')
Write-Host "sita-mentor deployed at: $MentorUrl" -ForegroundColor Green

# -------------------------------------------------------------------------
# 9. Update Backend with Mentor URL
# -------------------------------------------------------------------------
Write-Host "Updating sita-backend with Mentor URL..." -ForegroundColor Cyan
gcloud run services update sita-backend `
    --region $REGION `
    --update-env-vars "MENTOR_AGENT_URL=$MentorUrl" `
    --quiet

# -------------------------------------------------------------------------
# 10. Deploy Other Agents
# -------------------------------------------------------------------------
foreach ($Service in $Agents.Keys) {
    $Source = $Agents[$Service]
    Write-Host "Deploying $Service from $Source..." -ForegroundColor Cyan
    
    $IsRoot = $Source -like "*.py"
    
    Prepare-Agent -AgentName $Service -SourceDir $Source -IsRootFile $IsRoot

    # Build and Deploy from the PREPARED directory
    gcloud builds submit "build\$Service" --tag "gcr.io/$PROJECT_ID/$Service" --quiet
    
    gcloud run deploy $Service `
        --image "gcr.io/$PROJECT_ID/$Service" `
        --platform managed `
        --region $REGION `
        --allow-unauthenticated `
        --set-env-vars="BACKEND_URL=$BACKEND_URL,GOOGLE_API_KEY=AIzaSyBWLei-dXfK2PaJSw-vjdJnYHUe73MoJwg" `
        --quiet
}

# --- 3. DEPLOY FRONTEND ---
Write-Host "[3/3] Deploying Frontend..." -ForegroundColor Yellow

Write-Host "Updating frontend configuration with Backend URL..." -ForegroundColor Gray
# Update .env.production with real backend URL
$EnvContent = "VITE_BACKEND_URL=$BACKEND_URL`nVITE_GCP_PROJECT_ID=$PROJECT_ID"
Set-Content -Path "sita-frontend\.env.production" -Value $EnvContent

gcloud run deploy sita-frontend `
    --source ./sita-frontend `
    --platform managed `
    --region $REGION `
    --allow-unauthenticated `
    --quiet

$FRONTEND_URL = gcloud run services describe sita-frontend --platform managed --region $REGION --format 'value(status.url)' 2>$null

Write-Host "========================================================" -ForegroundColor Green
Write-Host "Deployment Complete!" -ForegroundColor Green
Write-Host "Backend URL:  $BACKEND_URL"
Write-Host "Frontend URL: $FRONTEND_URL"
