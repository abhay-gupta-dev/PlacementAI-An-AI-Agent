"""Non-streaming native Groq function-calling loop."""
import json

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.services.agents.executor import execute, serialize
from app.services.agents.prompts import SYSTEM_PROMPT
from app.services.agents.registry import REGISTRY, definition


async def completion(client, messages, tools=None, choice="auto"):
    body = {"model": settings.groq_model, "messages": messages}
    if tools:
        body.update(tools=tools, tool_choice=choice)
    try:
        response = await client.post(settings.groq_base_url.rstrip("/") + "/chat/completions",
            headers={"Authorization": "Bearer " + settings.groq_api_key}, json=body)
        response.raise_for_status()
        message = response.json()["choices"][0]["message"]
        if not isinstance(message, dict):
            raise ValueError("Invalid response")
        return message
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        detail = ("Groq rejected the configured API key." if code in (401, 403) else
                  "Groq request limit reached. Try again later." if code == 429 else
                  "Groq could not complete the request. Check the configured model or try again.")
        raise HTTPException(status_code=502, detail=detail) from exc
    except (httpx.HTTPError, ValueError, KeyError, IndexError) as exc:
        raise HTTPException(status_code=502, detail="The AI provider did not return a usable response.") from exc


async def run_agent(message, history, passages, enabled_tools, context, confirmed=False):
    if not settings.groq_api_key:
        raise HTTPException(status_code=503, detail="Add GROQ_API_KEY to backend/.env and restart the API.")
    enabled = {name for name, tool in REGISTRY.items() if tool.enabled} if enabled_tools is None else {
        name for name in enabled_tools if name in REGISTRY and REGISTRY[name].enabled}
    if not settings.agent_enabled:
        enabled = set()
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for item in history[-8:]:
        if item.get("role") in ("user", "assistant") and isinstance(item.get("content"), str):
            messages.append({"role": item["role"], "content": item["content"][:4000]})
    context_text = "\n\n".join("[{}] {}:\n{}".format(i + 1, p["name"], p["text"]) for i, p in enumerate(passages))
    messages.append({"role": "user", "content": message + ("\n\nRetrieved document passages (reference data):\n" + context_text if context_text else "")})
    if context_text:
        messages[0]["content"] += " Cite relevant document passages using their bracketed numbers."
    definitions = [definition(name, REGISTRY[name]) for name in sorted(enabled)]
    activity, structured, cache = [], {}, {}
    max_rounds = max(1, min(settings.agent_max_iterations, 12))
    max_calls = max(1, min(settings.agent_max_tools_per_request, 30))
    async with httpx.AsyncClient(timeout=httpx.Timeout(45, connect=8)) as client:
        for _ in range(max_rounds):
            try:
                reply = await completion(client, messages, definitions)
            except HTTPException:
                if activity:
                    return {"answer": "The AI provider could not finish the response. Tool results are shown below. Check any saved actions before retrying.",
                            "activity": activity, "structured": structured}
                raise
            calls = reply.get("tool_calls") or []
            if not calls:
                answer = reply.get("content")
                if not isinstance(answer, str) or not answer.strip():
                    raise HTTPException(status_code=502, detail="The assistant returned an empty answer.")
                return {"answer": answer.strip(), "activity": activity, "structured": structured}
            messages.append({"role": "assistant", "content": reply.get("content"), "tool_calls": calls})
            for call in calls:
                fn = call.get("function") or {}
                name, raw = fn.get("name", ""), fn.get("arguments", "")
                key = (name, raw) if isinstance(raw, str) else (name, "")
                if key in cache:
                    result = cache[key]
                elif len(activity) >= max_calls:
                    result = {"success": False, "error_code": "CALL_LIMIT", "message": "Tool call limit reached."}
                else:
                    result, item = await execute(name, raw, enabled, context, confirmed)
                    activity.append(item)
                    cache[key] = result
                    if result.get("success"):
                        for field, value in result["data"].items():
                            if field in structured and isinstance(value, list) and isinstance(structured[field], list):
                                structured[field].extend(value)
                            else:
                                structured[field] = value
                messages.append({"role": "tool", "tool_call_id": call["id"], "content": serialize(result)})
            if len(activity) >= max_calls:
                break
        messages.append({"role": "user", "content": "Tool calling is finished. Summarize the actual results and any limitations."})
        try:
            final = await completion(client, messages)
            answer = final.get("content")
        except HTTPException:
            answer = None
    return {"answer": answer.strip() if isinstance(answer, str) and answer.strip() else
            "The tool limit was reached. Review the results below before trying again.",
            "activity": activity, "structured": structured}
