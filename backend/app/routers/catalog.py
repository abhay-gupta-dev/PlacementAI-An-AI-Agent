import asyncio
from dataclasses import asdict
import time

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import cast, func, select
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.catalog import CatalogProblem
from app.services.catalog.providers import CodeforcesProvider, ProviderError

router = APIRouter(prefix="/catalog", tags=["coding catalog"])
_live_cache = None
_live_lock = asyncio.Lock()
_retry_after = 0.0


@router.get("/live/codeforces")
async def live_codeforces(
    q: str = Query(default="", max_length=100),
    topic: str | None = Query(default=None, max_length=80),
    difficulty: str | None = Query(default=None, pattern="^(Easy|Medium|Hard)$"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
):
    global _live_cache, _retry_after
    async with _live_lock:
        if _live_cache is None or time.monotonic() - _live_cache[0] > 3600:
            if time.monotonic() < _retry_after:
                raise HTTPException(status_code=503, detail="Codeforces is currently unavailable. Try again later.")
            try:
                rows = await CodeforcesProvider().fetch()
            except ProviderError as exc:
                _retry_after = time.monotonic() + 30
                raise HTTPException(status_code=503, detail="Codeforces is currently unavailable. Try again later.") from exc
            _live_cache = (time.monotonic(), rows)
        rows = _live_cache[1]
    matches = [
        item for item in rows
        if (not q or q.casefold() in item.title.casefold())
        and (not topic or topic in item.topic_tags)
        and (not difficulty or item.difficulty == difficulty)
    ]
    matches.sort(key=lambda item: item.external_id)
    return {"total": len(matches), "offset": offset, "limit": limit,
            "items": [asdict(item) for item in matches[offset:offset + limit]]}


class CatalogItem(BaseModel):
    id: int
    provider: str
    external_id: str
    title: str
    difficulty: str | None
    rating: int | None
    topic_tags: list[str]
    source_url: str
    content_license: str

    model_config = {"from_attributes": True}


class CatalogPage(BaseModel):
    total: int
    offset: int
    limit: int
    items: list[CatalogItem]


@router.get("/problems", response_model=CatalogPage)
def list_catalog(
    q: str = Query(default="", max_length=100),
    provider: str | None = Query(default=None, max_length=40),
    topic: str | None = Query(default=None, max_length=80),
    difficulty: str | None = Query(default=None, pattern="^(Easy|Medium|Hard)$"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    filters = []
    if q.strip():
        filters.append(CatalogProblem.title.icontains(q.strip(), autoescape=True))
    if provider:
        filters.append(CatalogProblem.provider == provider.lower())
    if difficulty:
        filters.append(CatalogProblem.difficulty == difficulty)
    if topic:
        if db.get_bind().dialect.name == "postgresql":
            filters.append(cast(CatalogProblem.topic_tags, JSONB).contains([topic]))
        elif db.get_bind().dialect.name == "sqlite":
            tags = func.json_each(CatalogProblem.topic_tags).table_valued("value").alias("tags")
            filters.append(select(tags.c.value).where(tags.c.value == topic).exists())
        else:
            raise ValueError("Unsupported catalog database dialect.")
    total = db.scalar(select(func.count()).select_from(CatalogProblem).where(*filters)) or 0
    rows = db.scalars(
        select(CatalogProblem).where(*filters)
        .order_by(CatalogProblem.provider, CatalogProblem.external_id).offset(offset).limit(limit)
    ).all()
    return CatalogPage(total=total, offset=offset, limit=limit, items=rows)
