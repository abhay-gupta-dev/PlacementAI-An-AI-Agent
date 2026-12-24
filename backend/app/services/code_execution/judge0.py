"""Judge0 CE HTTP adapter. All program execution happens on the configured service."""
import asyncio
import base64
import time

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.services.code_execution.schemas import ExecutionResult

STATUS = {
    3: "accepted", 4: "wrong_answer", 5: "time_limit_exceeded", 6: "compilation_error",
    7: "runtime_error", 8: "runtime_error", 9: "runtime_error", 10: "runtime_error",
    11: "runtime_error", 12: "runtime_error", 13: "runner_error", 14: "runner_error",
}


def encode(text: str) -> str:
    return base64.b64encode(text.encode()).decode()


def decode(text) -> str:
    if not text:
        return ""
    try:
        return base64.b64decode(text).decode("utf-8", errors="replace")
    except (ValueError, TypeError):
        return str(text)


def normalized_output(text: str) -> str:
    return text.replace("\r\n", "\n").rstrip()


async def run_one(client: httpx.AsyncClient, source: str, language_id: int, case: dict,
                  time_limit: int, memory_limit: int) -> ExecutionResult:
    root = (settings.judge0_base_url or "").rstrip("/")
    headers = {"X-Auth-Token": settings.judge0_api_key} if settings.judge0_api_key else {}
    body = {"source_code": encode(source), "language_id": language_id,
            "stdin": encode(case.get("stdin", "")), "cpu_time_limit": time_limit,
            "wall_time_limit": max(time_limit * 3, 5), "memory_limit": memory_limit}
    if case.get("expected") is not None:
        body["expected_output"] = encode(case["expected"])
    async def submit_and_poll():
        response = await client.post(root + "/submissions", params={"base64_encoded": "true", "wait": "false"},
                                     headers=headers, json=body)
        response.raise_for_status()
        token = response.json().get("token")
        if not isinstance(token, str) or not token:
            raise ValueError("Missing submission token")
        for _ in range(100):
            await asyncio.sleep(0.4)
            response = await client.get(root + "/submissions/" + token,
                params={"base64_encoded": "true", "fields": "stdout,stderr,compile_output,message,status,time,memory"},
                headers=headers)
            response.raise_for_status()
            result = response.json()
            status_info = result.get("status") or {}
            status_id = status_info.get("id")
            if status_id not in (1, 2):
                break
        else:
            raise asyncio.TimeoutError
        return result, status_info, status_id
    try:
        result, status_info, status_id = await asyncio.wait_for(submit_and_poll(), max(1, settings.judge0_request_timeout))
    except (TimeoutError, asyncio.TimeoutError):
        return {"verdict": "runner_timeout", "stdout": "", "stderr": "The runner timed out.",
                "runtime_ms": None, "memory_kb": None}
    except (httpx.HTTPError, ValueError, AttributeError) as exc:
        raise HTTPException(status_code=502, detail="The configured Judge0 service could not complete the request.") from exc
    stdout = decode(result.get("stdout"))
    stderr = decode(result.get("compile_output") or result.get("stderr") or result.get("message"))
    verdict = STATUS.get(status_id, "runner_error")
    if "memory limit" in str(status_info.get("description", "")).lower():
        verdict = "memory_limit_exceeded"
    if verdict == "accepted" and case.get("expected") is not None:
        if normalized_output(stdout) != normalized_output(case["expected"]):
            verdict = "wrong_answer"
    try:
        runtime = round(float(result["time"]) * 1000) if result.get("time") is not None else None
        memory = int(result["memory"]) if result.get("memory") is not None else None
    except (TypeError, ValueError):
        runtime, memory = None, None
    return {"verdict": verdict, "stdout": stdout[:4000], "stderr": stderr[:4000],
            "runtime_ms": runtime, "memory_kb": memory}


async def run_cases(source_code: str, language: str, tests: list[dict],
                    time_limit: int, memory_limit: int) -> list[ExecutionResult]:
    language_id = settings.judge0_language_ids.get(language)
    if not settings.judge0_base_url or not language_id:
        raise HTTPException(status_code=503, detail="Configure Judge0 and the requested language ID.")
    async with httpx.AsyncClient(timeout=settings.judge0_request_timeout) as client:
        results = []
        for index, case in enumerate(tests):
            result = await run_one(client, source_code, language_id, case, time_limit, memory_limit)
            results.append({"case": index + 1, **result})
            if result["verdict"] in {"compilation_error", "runtime_error", "time_limit_exceeded",
                                     "memory_limit_exceeded", "runner_error", "runner_timeout"}:
                break
        return results
