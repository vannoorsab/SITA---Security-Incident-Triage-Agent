from __future__ import annotations
import json
from fastapi import FastAPI, HTTPException
from gemini_wrapper import call_gemini
from prompts import build_attack_chain_prompt
from schemas import AttackChainRequest, AttackChainResult

app = FastAPI(title="SITA Attack Chain Agent")

@app.post("/agent/attack_chain")
async def attack_chain(request: AttackChainRequest) -> AttackChainResult:
    # Convert Pydantic models to dicts for json dump
    events_dicts = [e.model_dump() for e in request.events]
    prompt = build_attack_chain_prompt(events_dicts)
    raw = call_gemini(prompt)
    try:
        json_str = raw.strip()
        if "```json" in json_str:
            json_str = json_str.split("```json")[1].split("```")[0].strip()
        elif "```" in json_str:
             json_str = json_str.split("```")[1].split("```")[0].strip()

        data = json.loads(json_str)
        return AttackChainResult(**data)
    except Exception as e:
        # Fallback for resiliency
        return AttackChainResult(
             narrative=f"Error parsing LLM response. Raw: {raw}",
             kill_chain_phase="Unknown",
             related_entities=[],
             confidence_score=0.0
        )
