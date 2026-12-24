import json
import re

import httpx
from fastapi import HTTPException, status

from app.core.config import settings


async def generate_json(system_prompt: str, user_prompt: str) -> dict:
    if not settings.groq_api_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="AI analysis is not configured. Add GROQ_API_KEY to backend/.env and restart the API.")
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(45.0, connect=8.0)) as client:
            response = await client.post(
                f"{settings.groq_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.groq_api_key}"},
                json={
                    "model": settings.groq_model,
                    "messages": [
                        {"role": "system", "content": system_prompt + " Return one valid JSON object only."},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"},
                },
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", content, re.DOTALL)
            if not match:
                raise ValueError("The AI provider returned an invalid structured response")
            return json.loads(match.group(0))
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403):
            detail = "Groq rejected the configured API key. Check GROQ_API_KEY."
        elif exc.response.status_code == 429:
            detail = "The Groq request limit was reached. Wait a moment and try again."
        else:
            detail = "The AI provider could not complete this request. Try again later."
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=detail) from exc
    except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="The AI provider returned an unusable response. Try again later.") from exc
