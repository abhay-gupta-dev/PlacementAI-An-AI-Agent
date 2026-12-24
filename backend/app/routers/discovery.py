"""Public discovery for guests and signed-in users."""
import asyncio
import time

import httpx
from fastapi import APIRouter, Query

from app.services.jobs.aggregator import search_jobs, filter_jobs, deduplicate
from app.services.jobs.base import job_record

router = APIRouter(prefix="/discovery", tags=["job discovery"])
_remote_cache = None


async def remote_ok():
    global _remote_cache
    if _remote_cache and time.monotonic() - _remote_cache[0] < 1800:
        return _remote_cache[1], None
    try:
        async with httpx.AsyncClient(timeout=12, follow_redirects=True,
                                     headers={"User-Agent": "PlacementAI job discovery"}) as client:
            response = await client.get("https://remoteok.com/api")
            response.raise_for_status()
            payload = response.json()
        rows = []
        for item in payload if isinstance(payload, list) else []:
            if not isinstance(item, dict):
                continue
            row = job_record(id=item.get("id"), title=item.get("position"), company=item.get("company"),
                location=item.get("location"), description=item.get("description"), url=item.get("url"),
                employment=None, date=item.get("date"), provider="Remote OK", remote=True)
            if row:
                rows.append(row)
        _remote_cache = (time.monotonic(), rows)
        return rows, None
    except (httpx.HTTPError, ValueError, TypeError):
        return (_remote_cache[1] if _remote_cache else []), "Remote OK is currently unavailable."


@router.get("/jobs")
async def discover_jobs(q: str = Query(default="software", max_length=100),
                        location: str = Query(default="", max_length=100), early_career: bool = False):
    public, extra = await asyncio.gather(search_jobs(q, location, experience="entry" if early_career else "", page_size=100),
                                         remote_ok())
    extra_rows, note = extra
    extra_rows = filter_jobs(extra_rows, q, location, experience="entry" if early_career else "")
    rows = deduplicate([*public["results"], *extra_rows])
    return {"results": rows[:60], "sources": [*public["sources"], "Remote OK"],
            "notes": [*public["notes"], *([note] if note else [])]}
