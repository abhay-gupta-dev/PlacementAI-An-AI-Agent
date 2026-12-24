import asyncio
import io
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, patch
import zipfile

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database.connection import Base
import app.models  # Load model metadata.
from app.routers.interview import StartInterview, SubmitAnswer, answer_interview, start_interview
from app.routers.assistant import ChatRequest, send_message
from app.models.workspace_media import AssistantConversation, AssistantDocument
from app.services.assistant_documents import chunk_document, extract_document, retrieve
from app.services.interview_plan import interview_plan


class WorkspaceFeatureTests(unittest.TestCase):
    def test_interview_versions_preserve_legacy_and_expand_coverage(self):
        legacy = interview_plan("mixed", "Developer", version=1)
        current = interview_plan("mixed", "Developer", version=2)
        self.assertEqual(legacy[0], current[0])
        self.assertGreater(len(current), len(legacy))
        self.assertTrue({"Quantitative aptitude", "Logical reasoning", "Verbal ability", "System design", "Dynamic programming", "Resume"}
                        .issubset({focus for focus, _ in current}))

    def test_interview_starts_at_intro_and_covers_topics(self):
        plan = interview_plan("mixed", "Software Engineer")
        self.assertEqual(plan[0][0], "Introduction")
        self.assertTrue({"Stacks and queues", "SQL", "Operating systems", "Networking", "Teamwork"}
                        .issubset({focus for focus, _ in plan}))
        for kind in ("behavioral", "technical", "mixed"):
            self.assertEqual(interview_plan(kind, "Developer")[0][0], "Introduction")

    def test_planned_interview_runs_in_order(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        user = SimpleNamespace(id=1)
        try:
            with Session(engine) as db, patch("app.routers.interview.generate_json", new_callable=AsyncMock) as generate:
                generate.return_value = {"score": 8, "strengths": [], "improvements": [], "ideal_answer_outline": []}
                async def run():
                    result = await start_interview(StartInterview(target_role="Developer", interview_type="technical"), user, db)
                    plan = interview_plan("technical", "Developer")
                    self.assertEqual(result["question"], plan[0][1])
                    session_id = result["id"]
                    for index in range(len(plan)):
                        result = await answer_interview(session_id,
                            SubmitAnswer(answer="This is my considered answer to the question."), user, db)
                        if index < len(plan) - 1:
                            self.assertEqual(result["next_question"], plan[index + 1][1])
                    self.assertEqual(result["status"], "completed")
                asyncio.run(run())
        finally:
            engine.dispose()

    def test_document_extraction_and_retrieval(self):
        self.assertEqual(extract_document("notes.txt", b"Python and databases"), "Python and databases")
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w") as archive:
            archive.writestr("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Graph algorithms</w:t></w:r></w:p></w:body></w:document>')
        self.assertEqual(extract_document("notes.docx", data.getvalue()), "Graph algorithms")
        docs = [SimpleNamespace(id=1, name="graphs", chunks=chunk_document("Graph traversal uses queues.")),
                SimpleNamespace(id=2, name="sql", chunks=chunk_document("SQL indexes accelerate queries."))]
        self.assertEqual(retrieve("graph traversal", docs)[0]["document_id"], 1)
        self.assertEqual(retrieve("unmatchedword", docs), [])

    def test_assistant_saves_grounded_reply(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        try:
            with Session(engine) as db:
                document = AssistantDocument(user_id=1, name="notes.txt", chunks=["A graph traversal can use a queue."])
                conversation = AssistantConversation(user_id=1, title="Graph question", messages=[])
                db.add_all([document, conversation])
                db.commit()
                with patch("app.routers.assistant.run_agent", new_callable=AsyncMock) as generate:
                    generate.return_value = {"answer": "A queue supports breadth-first traversal [1].", "activity": [], "structured": {}}
                    reply = asyncio.run(send_message(conversation.id, ChatRequest(message="How does graph traversal work?",
                        document_ids=[document.id]), SimpleNamespace(id=1), db))
                    self.assertEqual(reply["message"]["sources"][0]["document_id"], document.id)
                    self.assertIn("A graph traversal can use a queue.", generate.await_args.args[2][0]["text"])
                    self.assertEqual(len(conversation.messages), 2)
        finally:
            engine.dispose()


if __name__ == "__main__":
    unittest.main()
