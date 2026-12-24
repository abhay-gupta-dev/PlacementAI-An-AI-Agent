import unittest

from app.services.resume_ats import analyze_ats


class ResumeAtsTests(unittest.TestCase):
    def test_job_overlap_and_breakdown(self):
        result = analyze_ats(
            "student@example.com\nEducation\nExperience\nProjects\nSkills\nPython and SQL\n"
            "- Reduced processing time by 25%\n",
            "Experience with Python, SQL and Docker",
        )
        self.assertEqual(result["matched_skills"], ["Python", "SQL"])
        self.assertEqual(result["missing_skills"], ["Docker"])
        self.assertTrue(result["job_match_available"])
        self.assertEqual(result["available_points"], 100)
        self.assertGreater(result["score"], 0)
        self.assertLessEqual(result["score"], 100)

    def test_no_job_description(self):
        result = analyze_ats("Education\nSkills\nPython")
        self.assertFalse(result["job_match_available"])
        self.assertEqual(result["available_points"], 70)
        self.assertEqual(result["missing_skills"], [])

    def test_skill_boundaries(self):
        result = analyze_ats("JavaScript and PostgreSQL", "Java and SQL")
        self.assertEqual(result["matched_skills"], [])


if __name__ == "__main__":
    unittest.main()
