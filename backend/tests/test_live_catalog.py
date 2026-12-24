import asyncio
import unittest
from unittest.mock import AsyncMock, patch

from app.routers import catalog
from app.services.catalog.providers import normalize_codeforces


class LiveCatalogTests(unittest.TestCase):
    def test_cached_filter_and_pagination(self):
        rows = [
            normalize_codeforces({"contestId": 1, "index": "A", "name": "Math Task", "rating": 800, "tags": ["math"]}),
            normalize_codeforces({"contestId": 1, "index": "B", "name": "Graph Task", "rating": 1800, "tags": ["graphs"]}),
        ]
        with patch.object(catalog, "_live_cache", None), patch.object(catalog, "_retry_after", 0), \
             patch.object(catalog.CodeforcesProvider, "fetch", new_callable=AsyncMock, return_value=rows) as fetch:
            async def run():
                page = await catalog.live_codeforces(q="", topic="math", difficulty="Easy", offset=0, limit=20)
                self.assertEqual(page["total"], 1)
                self.assertEqual(page["items"][0]["external_id"], "1A")
                other = await catalog.live_codeforces(q="", topic=None, difficulty=None, offset=1, limit=1)
                self.assertEqual(len(other["items"]), 1)
            asyncio.run(run())
            fetch.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
