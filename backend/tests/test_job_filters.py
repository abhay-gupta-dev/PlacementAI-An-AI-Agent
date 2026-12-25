import unittest

from app.services.jobs.aggregator import filter_listing_options


class ListingFilterTests(unittest.TestCase):
    def test_job_type_and_work_mode(self):
        rows = [
            {"title": "Engineering Intern", "employment_type": "Internship", "location": "Remote", "remote_status": True},
            {"title": "Developer", "employment_type": "Full time", "location": "Hybrid, Pune"},
            {"title": "Designer", "employment_type": "Part time", "location": "On-site, Delhi"},
        ]
        self.assertEqual(filter_listing_options(rows, "internship", "remote"), rows[:1])
        self.assertEqual(filter_listing_options(rows, "full_time", "hybrid"), rows[1:2])
        self.assertEqual(filter_listing_options(rows, "part_time", "onsite"), rows[2:])
        self.assertEqual(filter_listing_options(rows, "contract", ""), [])
