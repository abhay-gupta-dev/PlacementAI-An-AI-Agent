import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException

from app.core.config import settings
from app.services.agents.agent_service import run_agent
from app.services.agents.reading_resources import reading_request, reading_resources, topic_search_link


class ReadingResourcesTests(unittest.IsolatedAsyncioTestCase):
    def test_request_types(self):
        self.assertEqual(reading_request("Give me 5 research papers on machine learning"),
                         ("papers", "machine learning", 5))
        self.assertEqual(reading_request("Recommend books for DSA"), ("books", "DSA", 6))
        self.assertEqual(reading_request("Recommend novels about science fiction"),
                         ("novels", "science fiction", 6))
        self.assertIsNone(reading_request("Explain a stack"))
        self.assertEqual(topic_search_link("What is SQL?")["kind"], "search")

    async def test_provider_failure_preserves_catalog_links(self):
        resources = [{"name": "Example", "url": "https://openlibrary.org/works/OL1W",
                      "description": "Author", "kind": "book"}]
        with patch.object(settings, "groq_api_key", "test"), patch(
            "app.services.agents.agent_service.reading_resources", new_callable=AsyncMock,
            return_value=resources), patch(
            "app.services.agents.agent_service.completion", new_callable=AsyncMock,
            side_effect=HTTPException(502)):
            result = await run_agent("Recommend books for DSA", [], [], None, {})
        self.assertEqual(result["structured"]["resources"], resources)

    async def test_no_provider_key_still_returns_reading_links(self):
        with patch.object(settings, "groq_api_key", None), patch(
            "app.services.agents.agent_service.reading_resources", new_callable=AsyncMock,
            return_value=[{"name": "Search Open Library", "url": "https://openlibrary.org/search"}]):
            result = await run_agent("Recommend novels about space", [], [], None, {})
        self.assertTrue(result["structured"]["resources"])

    async def test_conceptual_question_has_search_link_without_tools(self):
        with patch.object(settings, "groq_api_key", "test"), patch(
            "app.services.agents.agent_service.completion", new_callable=AsyncMock,
            return_value={"content": "SQL is a query language."}) as completion:
            result = await run_agent("What is SQL?", [], [], None, {})
        self.assertEqual(result["structured"]["resources"][0]["kind"], "search")
        self.assertEqual(completion.await_args.args[2], [])
