#!/bin/bash
set -e

# Configuration
PROJECT_ID="ardent-bulwark-448011-i1"
REGION="us-central1"

echo "Deploying SITA to GCP Project: $PROJECT_ID in $REGION"

# Enable services
# gcloud services enable cloudbuild.googleapis.com run.googleapis.com containerregistry.googleapis.com

# ==============================================================================
# 1. Deploy Backend
# ==============================================================================
echo "[1/3] Deploying Backend..."

gcloud builds submit --tag gcr.io/$PROJECT_ID/sita-backend ./sita-backend
gcloud run deploy sita-backend \
  --image gcr.io/$PROJECT_ID/sita-backend \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --set-env-vars MONGO_URI="mongodb+srv://vanursab18_db_user:xbfMJG5AOcokDygE@sita.1mjl34v.mongodb.net/?appName=SITA." # USER: UPDATE THIS

# Get the Backend URL
BACKEND_URL=$(gcloud run services describe sita-backend --platform managed --region $REGION --format 'value(status.url)')
echo "Backend deployed at: $BACKEND_URL"

# ==============================================================================
# 2. Deploy Agents
# ==============================================================================
echo "[2/3] Deploying Agents..."
AGENTS=("agent_analyzer" "orchestrator" "collector" "triage" "remediation" "reporter" "attack_chain" "prediction" "alerting" "learning" "mentor")

for agent in "${AGENTS[@]}"; do
  echo "Deploying $agent..."
  
  if [ -d "./$agent" ]; then
      gcloud builds submit --tag gcr.io/$PROJECT_ID/sita-$agent ./$agent
      gcloud run deploy sita-$agent \
      --image gcr.io/$PROJECT_ID/sita-$agent \
      --platform managed \
      --region $REGION \
      --allow-unauthenticated
  else
      echo "Warning: Directory ./$agent not found, skipping."
  fi
done

# ==============================================================================
# 3. Deploy Frontend
# ==============================================================================
echo "[3/3] Deploying Frontend..."

# Update key in .env for production build (Vite bakes this in at build time)
# We create a temporary .env.production file or append to it
echo "Updating frontend configuration with Backend URL..."
echo "VITE_BACKEND_URL=$BACKEND_URL" > ./sita-frontend/.env.production

# Build and Deploy Frontend
gcloud builds submit --tag gcr.io/$PROJECT_ID/sita-frontend ./sita-frontend
gcloud run deploy sita-frontend \
  --image gcr.io/$PROJECT_ID/sita-frontend \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated

FRONTEND_URL=$(gcloud run services describe sita-frontend --platform managed --region $REGION --format 'value(status.url)')

echo "========================================================"
echo "Deployment Complete!"
echo "Backend URL:  $BACKEND_URL"
echo "Frontend URL: $FRONTEND_URL"
echo "========================================================"
