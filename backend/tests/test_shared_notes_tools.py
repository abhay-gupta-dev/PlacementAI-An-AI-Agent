import asyncio
from io import BytesIO
import unittest
from unittest.mock import patch

import httpx
from fastapi import UploadFile
from pypdf import PdfWriter
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database.connection import Base
import app.models
from app.models.user import User
from app.routers.shared_notes import list_notes, upload_note
from app.schemas.profile import ProfileLink
from app.services.agents.agent_service import run_agent
from app.core.config import settings


class CommunityTests(unittest.TestCase):
    def test_shared_pdf_appears_for_other_member(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        try:
            with Session(engine) as db:
                a = User(name="Asha", email="a@example.org", hashed_password="fixture")
                b = User(name="Ravi", email="b@example.org", hashed_password="fixture")
                db.add_all([a, b]); db.commit()
                writer = PdfWriter()
                writer.add_blank_page(width=200, height=200)
                data = BytesIO()
                writer.write(data); data.seek(0)
                asyncio.run(upload_note("DBMS notes", "DBMS", "Examples",
                    UploadFile(file=data, filename="notes.pdf"), a, db))
                result = list_notes("", "", 1, b, db)
                self.assertEqual(result["total"], 1)
                self.assertEqual(result["items"][0]["author"], "Asha")
                self.assertFalse(result["items"][0]["can_delete"])
                self.assertEqual(list_notes("SQL", "", 1, b, db)["total"], 0)
        finally:
            engine.dispose()

    def test_profile_link_serialization(self):
        link = ProfileLink(label="GitHub", url="https://github.com/example")
        self.assertEqual(str(link.url), "https://github.com/example")

    def test_native_tool_loop(self):
        responses = iter([
            {"content": None, "tool_calls": [{"id": "call1", "type": "function",
                "function": {"name": "get_coding_question", "arguments": '{"topic":"array"}'}}]},
            {"content": "Found questions", "tool_calls": []},
        ])
        def handler(request):
            return httpx.Response(200, json={"choices": [{"message": next(responses)}]})
        client_type = httpx.AsyncClient
        with patch.object(settings, "groq_api_key", "test"), patch(
            "app.services.agents.agent_service.httpx.AsyncClient",
            side_effect=lambda **kwargs: client_type(transport=httpx.MockTransport(handler), **kwargs)):
            result = asyncio.run(run_agent("Find array questions", [], [], ["get_coding_question"], {}))
        # The mock uses the native function name and arguments below.
        self.assertEqual(result["activity"][0]["name"], "get_coding_question")
        self.assertTrue(result["structured"]["questions"])
