import asyncio
import json
import logging
import time
from datetime import date, datetime
from decimal import Decimal

from fastapi import HTTPException
from pydantic import ValidationError

from app.core.config import settings
from app.services.agents.registry import REGISTRY

log = logging.getLogger(__name__)


def json_default(value):
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    raise TypeError("Unsupported result type")


def serialize(value):
    return json.dumps(value, default=json_default, ensure_ascii=False)


def error(code, message):
    return {"success": False, "error_code": code, "message": message}


async def execute(name, raw_args, enabled, context, confirmed=False):
    started = time.monotonic()
    tool = REGISTRY.get(name)
    result = None
    status = "failed"
    if not tool or not tool.enabled or name not in enabled:
        result = error("TOOL_UNAVAILABLE", "This tool is unavailable for this request.")
        status = "unavailable"
    elif tool.writes and not confirmed:
        result = error("CONFIRMATION_REQUIRED", "Ask the user to confirm saving changes before calling this action.")
        status = "unavailable"
    else:
        try:
            args = tool.arguments.model_validate_json(raw_args)
        except (ValidationError, ValueError, TypeError):
            result = error("INVALID_ARGUMENTS", "The tool arguments were invalid.")
        else:
            try:
                if hasattr(args, "limit"):
                    args = args.model_copy(update={"limit": min(args.limit, max(1, settings.agent_max_result_items))})
                data = await asyncio.wait_for(tool.handler(args, {**context, "confirmed": confirmed}), timeout=max(1, settings.agent_tool_timeout_seconds))
                encoded = serialize(data)
                if len(encoded) > 40000:
                    result = error("RESULT_TOO_LARGE", "The result was too large. Narrow the request.")
                elif data.get("success") is False:
                    result = data
                    status = "unavailable"
                else:
                    result = {"success": True, "data": json.loads(encoded)}
                    status = "success"
            except TimeoutError:
                result = error("TIMEOUT", "The tool timed out. Check its status before retrying a saved action.")
            except HTTPException:
                result = error("SERVICE_UNAVAILABLE", "The requested service could not complete the operation.")
                status = "unavailable"
            except Exception:
                context["db"].rollback()
                result = error("TOOL_ERROR", "The tool could not complete the operation.")
    duration = round((time.monotonic() - started) * 1000)
    log.info("placement_tool name=%s status=%s duration_ms=%s", name if tool else "unknown", status, duration)
    return result, {"name": name if tool else "unknown", "status": status, "duration_ms": duration}
