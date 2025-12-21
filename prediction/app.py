from __future__ import annotations
import json
from fastapi import FastAPI, HTTPException
from gemini_wrapper import call_gemini
from prompts import build_prediction_prompt
from schemas import PredictionRequest, PredictionResult

app = FastAPI(title="SITA Prediction Agent")

@app.post("/agent/prediction")
async def prediction(request: PredictionRequest) -> PredictionResult:
    prompt = build_prediction_prompt(request.current_state)
    raw = call_gemini(prompt)
    try:
        json_str = raw.strip()
        if "```json" in json_str:
            json_str = json_str.split("```json")[1].split("```")[0].strip()
        elif "```" in json_str:
             json_str = json_str.split("```")[1].split("```")[0].strip()
        
        data = json.loads(json_str)
        return PredictionResult(**data)
    except Exception as e:
         return PredictionResult(
            likely_evolution="Analysis Failed",
            time_to_impact="Unknown",
            blast_radius="Unknown",
            prevention_window="Unknown"
        )
