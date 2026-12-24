import unittest
from datetime import timedelta

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.database.connection import Base
from app.models.user import User
from app.models.visit import DailyVisit
from app.routers.dashboard import VisitRequest, attendance, attendance_calendar, local_today, record_visit


class VisitCalendarTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine, tables=[User.__table__, DailyVisit.__table__])
        self.db = Session(self.engine)
        self.user = User(name="Student", email="student@example.com", hashed_password="unused")
        self.db.add(self.user)
        self.db.commit()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def test_visits_are_unique_and_history_starts_when_tracking_begins(self):
        request = VisitRequest(timezone_offset_minutes=0)
        record_visit(request, self.user, self.db)
        record_visit(request, self.user, self.db)
        self.assertEqual(len(self.db.scalars(select(DailyVisit)).all()), 1)
        result = attendance(0, self.user, self.db)
        self.assertEqual(len(result["days"]), 365)
        self.assertEqual(result["last_seven"][-1]["state"], "present")
        self.assertEqual(result["last_seven"][-2]["state"], "untracked")
        self.assertEqual(result["current_streak"], 1)

    def test_missed_days_after_tracking_are_absent(self):
        today = local_today(0)
        self.db.add(DailyVisit(user_id=self.user.id, visit_date=today - timedelta(days=3)))
        self.db.commit()
        record_visit(VisitRequest(timezone_offset_minutes=0), self.user, self.db)
        result = attendance(0, self.user, self.db)
        self.assertEqual([day["state"] for day in result["last_seven"][-4:]], ["present", "absent", "absent", "present"])
        self.assertEqual(result["year_days"], 2)

    def test_calendar_separates_years_and_marks_future_days(self):
        today = local_today(0)
        record_visit(VisitRequest(timezone_offset_minutes=0), self.user, self.db)
        current = attendance_calendar(0, today.year, self.user, self.db)
        previous = attendance_calendar(0, today.year - 1, self.user, self.db)
        self.assertEqual(current["days"][0]["date"], f"{today.year}-01-01")
        self.assertEqual(current["days"][-1]["date"], f"{today.year}-12-31")
        self.assertEqual(current["year_days"], 1)
        self.assertEqual(previous["year_days"], 0)
        self.assertTrue(all(day["state"] == "untracked" for day in previous["days"]))
