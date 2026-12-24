from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.catalog import CatalogProblem
from app.services.catalog.providers import CatalogProvider


class SyncTooSoon(RuntimeError):
    pass


@dataclass(frozen=True)
class SyncResult:
    inserted: int
    updated: int
    received: int


async def sync_catalog(db: Session, provider: CatalogProvider, *, force: bool = False) -> SyncResult:
    latest = db.scalar(select(func.max(CatalogProblem.last_synced_at)).where(CatalogProblem.provider == provider.name))
    if latest:
        if latest.tzinfo is None:
            latest = latest.replace(tzinfo=timezone.utc)
        age = (datetime.now(timezone.utc) - latest).total_seconds()
        if age < (3 if force else 600):
            raise SyncTooSoon("Catalog was synchronized recently. Try again later.")

    # Fetch before opening the write transaction, so a provider failure leaves data intact.
    incoming = await provider.fetch()
    unique = {item.external_id: item for item in incoming if item.provider == provider.name}
    now = datetime.now(timezone.utc)
    inserted = updated = 0
    try:
        existing = {
            row.external_id: row
            for row in db.scalars(select(CatalogProblem).where(CatalogProblem.provider == provider.name))
        }
        for external_id, item in unique.items():
            values = {
                "title": item.title, "difficulty": item.difficulty, "rating": item.rating,
                "topic_tags": item.topic_tags, "source_url": item.source_url,
                "content_license": item.content_license, "last_synced_at": now,
            }
            row = existing.get(external_id)
            if row is None:
                db.add(CatalogProblem(provider=provider.name, external_id=external_id, **values))
                inserted += 1
            else:
                for key, value in values.items():
                    setattr(row, key, value)
                updated += 1
        db.commit()
    except Exception:
        db.rollback()
        raise
    return SyncResult(inserted, updated, len(unique))
