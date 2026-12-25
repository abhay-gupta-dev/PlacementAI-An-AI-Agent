"""Non-streaming native Groq function-calling loop."""
import json
import re

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.services.agents.executor import execute, serialize
from app.services.agents.coding_platforms import requested_platform_count
from app.services.agents.reading_resources import reading_request, reading_resources, topic_search_link
from app.services.agents.prompts import SYSTEM_PROMPT
from app.services.agents.registry import REGISTRY, definition
from app.services.agents.career_resources import requested_resources
from app.services.jobs.resume_matching import role_from, wants_resume_jobs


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
        if code == 400 and tools:
            # Some providers reject a tool-call generation. Retry once as a text response.
            fallback = [*messages, {"role": "system", "content":
                "Tool calling is unavailable for this response. Answer from the supplied context. "
                "Do not claim live results or saved actions."}]
            return await completion(client, fallback)
        detail = ("Groq rejected the configured API key." if code in (401, 403) else
                  "Groq request limit reached. Try again later." if code == 429 else
                  "Groq could not complete the request. Check the configured model or try again.")
        raise HTTPException(status_code=502, detail=detail) from exc
    except (httpx.HTTPError, ValueError, KeyError, IndexError) as exc:
        raise HTTPException(status_code=502, detail="The AI provider did not return a usable response.") from exc


async def run_agent(message, history, passages, enabled_tools, context, confirmed=False):
    enabled = {name for name, tool in REGISTRY.items() if tool.enabled} if enabled_tools is None else {
        name for name in enabled_tools if name in REGISTRY and REGISTRY[name].enabled}
    if not settings.agent_enabled:
        enabled = set()
    count = requested_platform_count(message)
    if count is not None and "list_coding_platforms" in enabled:
        result, item = await execute("list_coding_platforms", json.dumps({"limit": count}), enabled, context, confirmed)
        if result.get("success"):
            platforms = result["data"]["platforms"]
            return {"answer": f"Here are {len(platforms)} coding practice platforms with direct links.",
                    "activity": [item], "structured": {"platforms": platforms}}
    reading = reading_request(message) if "find_career_resources" in enabled else None
    resources = await reading_resources(*reading) if reading else []
    if not settings.groq_api_key:
        if resources:
            return {"answer": "Here are reading resources from the available catalog. The links open catalog records or search results.",
                    "activity": [], "structured": {"resources": resources}}
        raise HTTPException(status_code=503, detail="Add GROQ_API_KEY to the backend environment.")
    links = resources or (requested_resources(message) if "find_career_resources" in enabled else [])
    # Provide a labelled discovery link for general educational questions. Keep
    # document contents and account-specific requests out of external search URLs.
    if (not links and not passages and "find_career_resources" in enabled
            and len(message) <= 200 and "\n" not in message
            and re.match(r"^(what|why|how|explain|define|describe|teach|compare)\b", message.strip(), re.I)
            and not re.search(r"@|\b(my|resume|cv|profile|account|password|email|interview session)\b", message, re.I)):
        links = [topic_search_link(message)]
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if links:
        messages[0]["content"] += ("\nSuggested resources for this request (reference data): " +
            json.dumps(links) + ". Use these links when relevant. Explain why each resource helps. "
            "Search links lead to search results, not verified individual sources. "
            "Do not invent URLs or citations. Give the answer itself as well as the links.")
    for item in history[-8:]:
        if item.get("role") in ("user", "assistant") and isinstance(item.get("content"), str):
            messages.append({"role": item["role"], "content": item["content"][:4000]})
    context_text = "\n\n".join("[{}] {}:\n{}".format(i + 1, p["name"], p["text"]) for i, p in enumerate(passages))
    messages.append({"role": "user", "content": message + ("\n\nRetrieved document passages (reference data):\n" + context_text if context_text else "")})
    if context_text:
        messages[0]["content"] += " Cite relevant document passages using their bracketed numbers."
    conceptual = bool(
        re.match(r"^(what is|what are|why is|why does|explain|define|describe)\b", message.strip(), re.I)
        and not re.search(r"\b(and|then|also)\s+(find|search|create|save|run|submit|evaluate|recommend|list|show)\b", message, re.I)
    )
    definitions = [definition(name, REGISTRY[name]) for name in sorted(enabled)] if not conceptual else []
    activity, structured, cache = [], ({"resources": links} if links else {}), {}
    if ("match_resume_jobs" in enabled and context.get("resume_document_id") and wants_resume_jobs(message)):
        args = json.dumps({"document_id": context["resume_document_id"], "role": role_from(message)})
        matched, item = await execute("match_resume_jobs", args, enabled, context, confirmed)
        activity.append(item)
        cache[("match_resume_jobs", args)] = matched
        if matched.get("success"):
            structured.update(matched["data"])
            messages[0]["content"] += ("\nResume-matched job search results: " + json.dumps(matched["data"]) +
                ". Explain the matches and any location mismatches. Use only these listings for claims of current openings.")
    max_rounds = max(1, min(settings.agent_max_iterations, 12))
    max_calls = max(1, min(settings.agent_max_tools_per_request, 30))
    async with httpx.AsyncClient(timeout=httpx.Timeout(45, connect=8)) as client:
        for _ in range(max_rounds):
            try:
                reply = await completion(client, messages, None if reading else definitions)
            except HTTPException:
                if resources:
                    return {"answer": "The AI explanation is currently unavailable. Here are the catalog results or search links.",
                            "activity": activity, "structured": structured}
                if activity:
                    return {"answer": "The AI provider could not finish the response. Tool results are shown below. Check any saved actions before retrying.",
                            "activity": activity, "structured": structured}
                raise
            calls = reply.get("tool_calls") or []
            if not calls:
                answer = reply.get("content")
                if not isinstance(answer, str) or not answer.strip():
                    if resources:
                        return {"answer": "The AI explanation was empty. Here are the catalog results or search links.",
                                "activity": activity, "structured": structured}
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
                                if field == "resources":
                                    structured[field] = list({item["url"]: item for item in structured[field]}.values())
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
