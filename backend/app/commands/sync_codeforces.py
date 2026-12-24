import argparse
import asyncio
import sys

from sqlalchemy.exc import SQLAlchemyError

from app.database.connection import SessionLocal
from app.services.catalog.providers import CodeforcesProvider, ProviderError
from app.services.catalog.sync import SyncTooSoon, sync_catalog


async def main() -> int:
    parser = argparse.ArgumentParser(description="Synchronize public Codeforces problem metadata.")
    parser.add_argument("--force", action="store_true", help="Skip the 10-minute local cooldown.")
    args = parser.parse_args()
    with SessionLocal() as db:
        try:
            result = await sync_catalog(db, CodeforcesProvider(), force=args.force)
        except (ProviderError, SyncTooSoon) as exc:
            print(str(exc), file=sys.stderr)
            return 1
        except SQLAlchemyError:
            print("Database operation failed. Check database availability and migrations.", file=sys.stderr)
            return 1
    print(f"Catalog synchronized: {result.inserted} inserted, {result.updated} updated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
