from __future__ import annotations
from fastapi import FastAPI
from prompts import build_alerting_prompt
from schemas import AlertingRequest, AlertingResult

app = FastAPI(title="SITA Alerting Agent")

@app.post("/agent/alerting")
async def alerting(request: AlertingRequest) -> AlertingResult:
    # In a real system, this would integration with Slack/SendGrid/Twilio
    # Here we mock it as requested.
    return AlertingResult(status="sent", delivered_to=request.channels)
