import asyncio
from datetime import datetime, timedelta, timezone
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.models.catalog import CatalogProblem
from app.routers.catalog import list_catalog
from app.services.catalog.providers import CodeforcesProvider, ProviderError, normalize_codeforces
from app.services.catalog.sync import SyncTooSoon, sync_catalog


def problem(title="Example", rating=1300):
    return {"contestId": 123, "index": "A", "name": title, "rating": rating, "tags": ["math", "math"]}


def transport_for(problems):
    return httpx.MockTransport(lambda request: httpx.Response(
        200, json={"status": "OK", "result": {"problems": problems}}
    ))


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        CatalogProblem.__table__.create(self.engine)
        self.db = Session(self.engine)

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def test_normalization(self):
        item = normalize_codeforces(problem())
        self.assertEqual(item.external_id, "123A")
        self.assertEqual(item.difficulty, "Medium")
        self.assertEqual(item.topic_tags, ["math"])
        self.assertEqual(item.source_url, "https://codeforces.com/problemset/problem/123/A")
        self.assertIsNone(normalize_codeforces({"name": "Missing ID"}))
        self.assertIsNone(normalize_codeforces(problem(rating=None)).difficulty)

    def test_sync_deduplicates_and_updates(self):
        provider = CodeforcesProvider(transport_for([problem(), problem()]))
        first = asyncio.run(sync_catalog(self.db, provider))
        self.assertEqual((first.inserted, first.updated, first.received), (1, 0, 1))
        with self.assertRaises(SyncTooSoon):
            asyncio.run(sync_catalog(self.db, provider))
        row = self.db.scalar(select(CatalogProblem))
        row.last_synced_at = datetime.now(timezone.utc) - timedelta(hours=1)
        self.db.commit()
        second = asyncio.run(sync_catalog(self.db, CodeforcesProvider(transport_for([problem("Updated")]))))
        self.assertEqual((second.inserted, second.updated), (0, 1))
        self.assertEqual(self.db.scalar(select(CatalogProblem)).title, "Updated")

    def test_catalog_filters_and_pagination(self):
        other = {**problem("Second", 2200), "index": "B"}
        asyncio.run(sync_catalog(self.db, CodeforcesProvider(transport_for([problem(), other]))))
        page = list_catalog(q="", provider="codeforces", topic=None, difficulty=None, offset=1, limit=1, db=self.db)
        self.assertEqual(page.total, 2)
        self.assertEqual(len(page.items), 1)
        filtered = list_catalog(q="second", provider=None, topic=None, difficulty="Hard", offset=0, limit=10, db=self.db)
        self.assertEqual(filtered.total, 1)
        tagged = list_catalog(q="", provider=None, topic="math", difficulty=None, offset=0, limit=10, db=self.db)
        self.assertEqual(tagged.total, 2)
        missing = list_catalog(q="", provider=None, topic="graphs", difficulty=None, offset=0, limit=10, db=self.db)
        self.assertEqual(missing.total, 0)

    def test_failed_fetch_preserves_catalog(self):
        asyncio.run(sync_catalog(self.db, CodeforcesProvider(transport_for([problem()]))))
        row = self.db.scalar(select(CatalogProblem))
        row.last_synced_at = datetime.now(timezone.utc) - timedelta(hours=1)
        self.db.commit()
        failing = CodeforcesProvider(httpx.MockTransport(lambda request: httpx.Response(400)))
        with self.assertRaises(ProviderError):
            asyncio.run(sync_catalog(self.db, failing))
        self.assertEqual(self.db.scalar(select(CatalogProblem)).title, "Example")

    def test_rate_limit_retries(self):
        calls = []
        def respond(request):
            calls.append(request)
            if len(calls) == 1:
                return httpx.Response(200, json={"status": "FAILED", "comment": "Call limit exceeded"})
            return httpx.Response(200, json={"status": "OK", "result": {"problems": [problem()]}})
        with patch("app.services.catalog.providers.asyncio.sleep", new_callable=AsyncMock) as sleep:
            items = asyncio.run(CodeforcesProvider(httpx.MockTransport(respond)).fetch())
        self.assertEqual(len(items), 1)
        self.assertEqual(len(calls), 2)
        sleep.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
