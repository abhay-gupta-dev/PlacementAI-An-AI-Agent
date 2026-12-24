import unittest

from app.data.problems import PROBLEMS, public_problem
from app.data.extra_problems import EXTRA_PROBLEMS


class ProblemLibraryTests(unittest.TestCase):
    def test_unique_slugs(self):
        slugs = [problem["slug"] for problem in PROBLEMS]
        self.assertEqual(len(slugs), len(set(slugs)))
        self.assertGreaterEqual(len(EXTRA_PROBLEMS), 16)

    def test_examples_and_cases(self):
        for problem in EXTRA_PROBLEMS:
            with self.subTest(problem=problem["slug"]):
                self.assertGreaterEqual(len(problem["tests"]), 3)
                self.assertEqual(problem["examples"][0]["input"], problem["tests"][0]["stdin"])
                self.assertEqual(problem["examples"][0]["output"], problem["tests"][0]["expected"])
                self.assertTrue(problem["statement"] and problem["constraints"])
                self.assertNotIn("tests", public_problem(problem))


if __name__ == "__main__":
    unittest.main()
