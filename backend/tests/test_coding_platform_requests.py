import unittest
from unittest.mock import patch

from app.core.config import settings
from app.services.agents.agent_service import run_agent
from app.services.agents.coding_platforms import requested_platform_count


class CodingPlatformRequestTests(unittest.IsolatedAsyncioTestCase):
    def test_count(self):
        self.assertEqual(requested_platform_count("give me 10 websites of coding practice platform"), 10)
        self.assertEqual(requested_platform_count("List five coding platforms"), 5)
        self.assertIsNone(requested_platform_count("Explain how coding platforms work"))

    async def test_direct_links_without_groq(self):
        with patch.object(settings, "groq_api_key", None):
            result = await run_agent("give me 10 websites of coding practice platform", [], [], None, {})
        platforms = result["structured"]["platforms"]
        self.assertEqual(len(platforms), 10)
        self.assertTrue(all(p["url"].startswith("https://") for p in platforms))
