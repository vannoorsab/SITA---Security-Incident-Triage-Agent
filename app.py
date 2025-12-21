import json, re
from fastapi import FastAPI, Request
from agent_wrapper import call_gemini, extract_generated_text

app = FastAPI()


@app.get("/health")
def health():
    return {"status": "ok"}


def build_prompt(text):
    return f"""
You are a senior cybersecurity incident response analyst embedded in a SOC.
Read the following log entry and produce **ONLY** a single JSON object with
no commentary or markdown. Use exactly this schema:

{{
  "severity": "one of: DEFAULT, DEBUG, INFO, WARNING, ERROR, HIGH, CRITICAL",
  "category": "short category such as AUTH, IAM, NETWORK, SYSTEM, APPLICATION, DATA, OTHER",
  "summary": "1–3 sentence human-readable summary of what happened",
  "root_cause": "short explanation of why this log/event occurred",
  "recommended_actions": [
    "immediate actions the on-call engineer should take right now",
    "each as a short imperative sentence"
  ],
  "remediation_steps": [
    "step-by-step technical remediation instructions if this is a security issue",
    "include concrete commands or GCP consoles to use when appropriate"
  ],
  "prevention_steps": [
    "actions that would reduce the chance of this issue recurring in the future",
    "e.g. hardening, policy changes, monitoring improvements"
  ],
  "recommended_next_steps": [
    "next steps for the SOC team such as tickets, notifications, or follow-up investigation",
    "ordered from highest to lowest priority"
  ]
}}

Rules:
- Always fill every field.
- Use HIGH or CRITICAL only for security-relevant or production-impacting issues.
- Severity must be a single word from the allowed list.
- Do not include any text outside the JSON object.

LOG:
{text}
"""


@app.post("/agent/execute")
async def execute(request: Request):
    body = await request.json()
    text = body.get("input")
    prompt = build_prompt(text)

    gemini_resp = call_gemini(prompt)
    generated = extract_generated_text(gemini_resp)

    try:
        m = re.search(r"\{[\s\S]*\}", generated)
        parsed = json.loads(m.group(0))
        return {"ok": True, "result": parsed}
    except Exception:
        return {"ok": False, "raw": generated}
