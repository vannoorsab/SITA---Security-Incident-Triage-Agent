from __future__ import annotations
import json
from fastapi import FastAPI, HTTPException
from gemini_wrapper import call_gemini
from prompts import build_learning_prompt
from schemas import LearningRequest, LearningResult

app = FastAPI(title="SITA Learning Agent")

@app.post("/agent/learning")
async def learning(request: LearningRequest) -> LearningResult:
    prompt = build_learning_prompt(request.incident_data)
    raw = call_gemini(prompt)
    try:
        json_str = raw.strip()
        if "```json" in json_str:
            json_str = json_str.split("```json")[1].split("```")[0].strip()
        elif "```" in json_str:
             json_str = json_str.split("```")[1].split("```")[0].strip()
        
        data = json.loads(json_str)
        return LearningResult(**data)
    except Exception as e:
        return LearningResult(
            new_patterns=[], 
            confidence_improvement="None"
        )
