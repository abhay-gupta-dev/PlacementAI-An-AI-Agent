import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

import app.models
from app.core.config import settings
from app.database.connection import Base
from app.services.agents.agent_service import run_agent
from app.services.agents.executor import execute, serialize
from app.services.agents.placement_tools import aptitude_rows, coding_rows, progress_data
from app.services.agents.registry import REGISTRY
from app.services.agents import tool_schemas as s


def call(name, arguments, ident="call1"):
    return {"id": ident, "type": "function", "function": {"name": name, "arguments": json.dumps(arguments)}}


class AgentTests(unittest.IsolatedAsyncioTestCase):
    async def test_conceptual_answer(self):
        with patch.object(settings, "groq_api_key", "test"), patch(
            "app.services.agents.agent_service.completion", new_callable=AsyncMock,
            return_value={"content": "A stack is LIFO."}) as completion:
            result = await run_agent("What is a stack?", [], [], None, {})
        self.assertEqual(result["answer"], "A stack is LIFO.")
        self.assertEqual(result["activity"], [])
        self.assertEqual(completion.await_count, 1)

    async def test_multiple_and_sequential_calls(self):
        replies = [
            {"content": None, "tool_calls": [call("get_coding_question", {"topic": "arrays"}, "a"),
                                             call("get_aptitude_question", {"topic": "Quantitative"}, "b")]},
            {"content": None, "tool_calls": [call("get_coding_question", {"difficulty": "Hard"}, "c")]},
            {"content": "Here are the questions."},
        ]
        with patch.object(settings, "groq_api_key", "test"), patch(
            "app.services.agents.agent_service.completion", new_callable=AsyncMock, side_effect=replies) as completion:
            result = await run_agent("Find questions", [], [], None, {})
        self.assertEqual(len(result["activity"]), 3)
        self.assertTrue(result["structured"]["questions"])
        self.assertTrue(result["structured"]["aptitude"])
        messages = completion.await_args.args[1]
        self.assertEqual([m["tool_call_id"] for m in messages if m["role"] == "tool"], ["a", "b", "c"])
        self.assertTrue(json.loads(next(m["content"] for m in messages if m["role"] == "tool"))["success"])

    async def test_invalid_and_unavailable_calls(self):
        for name, args, enabled, expected in [
            ("missing", "{}", set(), "TOOL_UNAVAILABLE"),
            ("get_coding_question", "{", set(REGISTRY), "INVALID_ARGUMENTS"),
            ("get_coding_question", '{"difficulty":"Impossible"}', set(REGISTRY), "INVALID_ARGUMENTS"),
            ("get_coding_question", "{}", set(), "TOOL_UNAVAILABLE"),
            ("save_user_goal", "{}", set(REGISTRY), "CONFIRMATION_REQUIRED"),
        ]:
            with self.subTest(name=name, args=args):
                result, activity = await execute(name, args, enabled, {}, False)
                self.assertEqual(result["error_code"], expected)
                self.assertNotEqual(activity["status"], "success")

    async def test_call_limit_and_final_response(self):
        replies = [{"tool_calls": [call("get_coding_question", {"topic": str(i)}, str(i)) for i in range(3)]},
                   {"content": "Partial results."}]
        with patch.object(settings, "groq_api_key", "test"), patch.object(settings, "agent_max_tools_per_request", 1), patch(
            "app.services.agents.agent_service.completion", new_callable=AsyncMock, side_effect=replies):
            result = await run_agent("Questions", [], [], None, {})
        self.assertEqual(len(result["activity"]), 1)
        self.assertEqual(result["answer"], "Partial results.")

    async def test_jobs_from_provider(self):
        found = {"results": [{"title": "Java intern", "company": "Example", "location": "India",
                              "job_url": "https://example.org/job", "provider": "Test"}],
                 "notes": ["Another source is unavailable."], "sources": ["Test"]}
        with patch("app.services.agents.placement_tools.search_jobs", new_callable=AsyncMock, return_value=found) as search:
            result, _ = await execute("search_jobs", '{"keyword":"Java","location":"India","limit":1}', set(REGISTRY), {})
        self.assertEqual(result["data"]["jobs"][0]["company"], "Example")
        self.assertEqual(search.await_args.args[1], "India")
        self.assertTrue(result["data"]["notes"])

    async def test_saved_goal_and_plan(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        try:
            with Session(engine) as db:
                ctx = {"user": SimpleNamespace(id=1), "db": db}
                args = '{"goal":"Practice DSA","target_role":"SDE"}'
                first, _ = await execute("save_user_goal", args, set(REGISTRY), ctx, True)
                second, _ = await execute("save_user_goal", args, set(REGISTRY), ctx, True)
                self.assertEqual(first["data"]["goal"]["id"], second["data"]["goal"]["id"])
                plan, _ = await execute("create_study_plan", '{"goal":"SDE","duration_days":8}', set(REGISTRY), ctx, True)
                self.assertTrue(plan["data"]["study_plan"]["persisted"])
                self.assertEqual(len(plan["data"]["study_plan"]["days"]), 8)
        finally:
            engine.dispose()

    async def test_runner_result_from_provider(self):
        output = [{"verdict": "compilation_error", "stdout": "", "stderr": "Compiler message",
                   "runtime_ms": None, "memory_kb": None}]
        with patch.object(settings, "judge0_base_url", "http://runner.example"), patch(
            "app.services.code_runner.run_cases", new_callable=AsyncMock, return_value=output):
            result, _ = await execute("run_code", '{"language":"java","source_code":"class A {}"}',
                                      set(REGISTRY), {"user": SimpleNamespace(id=42)})
        self.assertEqual(result["data"]["execution"]["verdict"], "compilation_error")

    async def test_iteration_limit(self):
        replies = [{"tool_calls": [call("get_coding_question", {})]}, {"content": "Summary"}]
        with patch.object(settings, "groq_api_key", "test"), patch.object(settings, "agent_max_iterations", 1), patch(
            "app.services.agents.agent_service.completion", new_callable=AsyncMock, side_effect=replies):
            result = await run_agent("Questions", [], [], None, {})
        self.assertEqual(result["answer"], "Summary")

    async def test_aptitude_evaluation_and_progress(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        try:
            with Session(engine) as db:
                ctx = {"user": SimpleNamespace(id=1), "db": db}
                result, _ = await execute("evaluate_aptitude_answer", '{"question_id":1,"selected_answer":1}', set(REGISTRY), ctx, True)
                self.assertTrue(result["data"]["evaluation"]["correct"])
                self.assertEqual(progress_data(ctx)["completed_by_type"]["aptitude"], 1)
                result, _ = await execute("evaluate_aptitude_answer", '{"question_id":1,"selected_answer":0}', set(REGISTRY), ctx, True)
                self.assertFalse(result["data"]["evaluation"]["correct"])
                self.assertEqual(progress_data(ctx)["completed_by_type"]["aptitude"], 1)
        finally:
            engine.dispose()

    def test_question_results_are_public(self):
        coding = coding_rows(s.Coding(limit=20), 20)
        aptitude = aptitude_rows(s.Aptitude(limit=20), 20)
        self.assertTrue(coding and aptitude)
        for q in coding:
            self.assertNotIn("tests", q)
        for q in aptitude:
            self.assertNotIn("answer", q)
            self.assertNotIn("explanation", q)
        self.assertIsInstance(json.loads(serialize(coding)), list)

    async def test_coding_platform_directory(self):
        result, activity = await execute("list_coding_platforms", '{"limit":10}', set(REGISTRY), {})
        platforms = result["data"]["platforms"]
        self.assertEqual(len(platforms), 10)
        self.assertEqual(len({p["url"] for p in platforms}), 10)
        self.assertTrue(all(p["url"].startswith("https://") for p in platforms))
        self.assertEqual(activity["status"], "success")
        result, _ = await execute("list_coding_platforms", '{"name":"LeetCode"}', set(REGISTRY), {})
        self.assertEqual(result["data"]["platforms"][0]["name"], "LeetCode")

    async def test_unavailable_resume_and_code(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        try:
            with Session(engine) as db:
                ctx = {"user": SimpleNamespace(id=1), "db": db}
                result, _ = await execute("analyze_resume", "{}", set(REGISTRY), ctx)
                self.assertEqual(result["error_code"], "SERVICE_UNAVAILABLE")
                with patch.object(settings, "judge0_base_url", None):
                    result, _ = await execute("run_code", '{"language":"python","source_code":"print(1)"}', set(REGISTRY), ctx)
                self.assertEqual(result["error_code"], "SERVICE_UNAVAILABLE")
        finally:
            engine.dispose()
