
import os
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, List
import json

# Absolute imports for shared modules
from schemas import MentorRequest, MentorResult
from prompts import build_mentor_prompt
from gemini_wrapper import GeminiWrapper

app = FastAPI()

# Initialize LLM Wrapper
# Ensure GOOGLE_API_KEY is set in environment or Pass directly if needed locally
gemini = GeminiWrapper(model_name="gemini-pro")

@app.post("/analyze", response_model=MentorResult)
async def analyze(req: MentorRequest):
    try:
        prompt = build_mentor_prompt(req)
        response_text = await gemini.generate(prompt)
        
        # Parse JSON response
        # Gemini might return markdown code blocks, strip them
        clean_text = response_text.replace("```json", "").replace("```", "").strip()
        
        try:
            data = json.loads(clean_text)
            return MentorResult(**data)
        except json.JSONDecodeError:
             # Fallback if valid JSON isn't returned
            return MentorResult(
                response=clean_text,
                suggested_actions=[]
            )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8080))
    uvicorn.run(app, host="0.0.0.0", port=port)
