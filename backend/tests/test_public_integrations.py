import unittest
from unittest.mock import AsyncMock, patch

import httpx

from app.services.jobs import arbeitnow, jobicy, remotive
from app.services.jobs.aggregator import deduplicate, filter_jobs, fetch_feed, _cache
from app.services.code_execution.judge0 import encode, run_one
from app.core.config import settings


class JobTests(unittest.TestCase):
    def test_normalization(self):
        r = remotive.normalize({"id": 1, "title": "Python Intern", "company_name": "A",
            "candidate_required_location": "Europe", "url": "https://example.org/1",
            "description": "<p>Python</p>", "job_type": "internship"})
        j = jobicy.normalize({"id": 2, "jobTitle": "Java Developer", "companyName": "B",
            "jobGeo": "Anywhere", "url": "https://example.org/2", "jobLevel": "Senior"})
        a = arbeitnow.normalize({"slug": "a", "title": "Developer", "company_name": "C",
            "location": "Berlin", "remote": False, "url": "https://example.org/3", "created_at": 1700000000})
        self.assertEqual(r["description"], "Python")
        self.assertEqual(j["location"], "Anywhere")
        self.assertFalse(a["remote_status"])
        self.assertTrue(a["published_date"].startswith("2023"))
        self.assertEqual(filter_jobs([r, j, a], "Python", remote=True, internship=True), [r])
        self.assertEqual(filter_jobs([r, j, a], location="India"), [])
        self.assertEqual(deduplicate([r, r, j]), [r, j])

    def test_provider_failure(self):
        async def check():
            _cache.clear()
            with patch("httpx.AsyncClient.get", new_callable=AsyncMock, side_effect=httpx.ConnectError("offline")):
                rows, note = await fetch_feed("Remotive")
            self.assertEqual(rows, [])
            self.assertIn("unavailable", note)
            _cache.clear()
        import asyncio
        asyncio.run(check())


class JudgeTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.url = patch.object(settings, "judge0_base_url", "http://judge0.test")
        self.url.start()
        self.addCleanup(self.url.stop)

    async def test_polling_and_verdicts(self):
        for status, stdout, expected, verdict in [
            (3, "ok", "ok", "accepted"), (3, "bad", "ok", "wrong_answer"),
            (6, "", "ok", "compilation_error")]:
            replies = iter([{"status": {"id": 2}}, {"status": {"id": status},
                "stdout": encode(stdout), "compile_output": encode("error") if status == 6 else None,
                "time": "0.012", "memory": 1024}])
            def handler(request):
                if request.method == "POST":
                    self.assertIn(b"source_code", request.content)
                    return httpx.Response(201, json={"token": "example"})
                return httpx.Response(200, json=next(replies))
            async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
                with patch("app.services.code_execution.judge0.asyncio.sleep", new_callable=AsyncMock):
                    result = await run_one(client, "print('ok')", 71, {"stdin": "", "expected": expected}, 2, 128000)
            self.assertEqual(result["verdict"], verdict)
            self.assertEqual(result["runtime_ms"], 12)
            self.assertEqual(result["memory_kb"], 1024)

    async def test_timeout(self):
        async def slow(*args, **kwargs):
            raise TimeoutError
        async with httpx.AsyncClient() as client:
            with patch.object(client, "post", side_effect=slow):
                result = await run_one(client, "x", 71, {"stdin": ""}, 2, 128000)
        self.assertEqual(result["verdict"], "runner_timeout")
