import json
import unittest
from pathlib import Path

from app.services.jobs.base import plain
from app.services.jobs.company_boards import greenhouse_record, lever_record
from app.services.jobs.aggregator import deduplicate, diversify


class ExpandedCatalogTests(unittest.TestCase):
    def test_descriptions_are_readable(self):
        self.assertEqual(plain("&lt;p&gt;Build &amp;amp; test&lt;/p&gt;<pre>raw code</pre><script>hidden</script>"),
                         "Build & test")

    def test_company_links_and_diversity(self):
        a = greenhouse_record("Example", {"id": 1, "title": "Engineer", "location": {"name": "Remote"},
            "absolute_url": "https://example.org/jobs/1", "content": "<p>Build software</p>"})
        b = lever_record("Other", {"id": "2", "text": "Developer", "categories": {"location": "India"},
            "applyUrl": "https://example.org/jobs/2/apply", "descriptionPlain": "Build apps"})
        self.assertEqual(a["description"], "Build software")
        self.assertTrue(a["remote_status"])
        self.assertEqual(b["job_url"], "https://example.org/jobs/2/apply")
        self.assertEqual(len(deduplicate([a, a, b])), 2)
        self.assertEqual([x["provider"] for x in diversify([a, b])], ["Greenhouse", "Lever"])

    def test_bundled_problem_metadata(self):
        root = Path(__file__).resolve().parents[2] / "frontend" / "src" / "data"
        for name, platform, host in [("leetcodeCatalog.json", "LeetCode", "leetcode.com"),
                                     ("codeforcesCatalog.json", "Codeforces", "codeforces.com")]:
            with self.subTest(platform=platform):
                rows = json.loads((root / name).read_text(encoding="utf-8"))
                self.assertEqual(len(rows), 1000)
                self.assertEqual(len({r["slug"] for r in rows}), 1000)
                self.assertTrue(all(r["platform"] == platform and host in r["source_url"] for r in rows))
                self.assertTrue(all("statement" not in r and "solution" not in r for r in rows))
