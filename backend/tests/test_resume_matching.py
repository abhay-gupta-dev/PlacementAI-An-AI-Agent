import unittest

from app.services.jobs.resume_matching import rank_jobs, role_from, wants_resume_jobs


class ResumeMatchingTests(unittest.TestCase):
    def test_role_and_skill_ranking(self):
        rows = [
            {"title": "Senior Data Analyst", "location": "India", "description": "SQL Python"},
            {"title": "Data Analyst", "location": "India", "description": "SQL Excel"},
            {"title": "Data Analyst", "location": "London", "description": "SQL Python Excel"},
            {"title": "Frontend Engineer", "location": "India", "description": "React"},
        ]
        result = rank_jobs(rows, "Skills: SQL, Excel, Python", "Data Analyst", "India", True)
        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["matched_skills"], ["SQL", "Excel"])
        self.assertTrue(result[0]["location_match"])
        self.assertFalse(result[1]["location_match"])

    def test_intent_and_role(self):
        self.assertTrue(wants_resume_jobs("Find jobs based on my resume"))
        self.assertFalse(wants_resume_jobs("Explain SQL joins"))
        self.assertEqual(role_from("Junior Data Analyst with SQL"), "Data Analyst")
