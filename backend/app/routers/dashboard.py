from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.interview import InterviewSession
from app.models.job import SavedJob
from app.models.practice import PracticeActivity
from app.models.user import User
from app.models.visit import DailyVisit
from app.routers.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class VisitRequest(BaseModel):
    timezone_offset_minutes: int = Field(ge=-840, le=840)


def local_today(offset: int):
    return (datetime.now(timezone.utc) - timedelta(minutes=offset)).date()


@router.post("/visit")
def record_visit(payload: VisitRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today = local_today(payload.timezone_offset_minutes)
    exists = db.scalar(select(DailyVisit.id).where(DailyVisit.user_id == user.id, DailyVisit.visit_date == today))
    if not exists:
        db.add(DailyVisit(user_id=user.id, visit_date=today))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()  # Another tab may have recorded the same day.
    return {"date": today.isoformat()}


@router.get("/attendance")
def attendance(timezone_offset_minutes: int = Query(ge=-840, le=840), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today = local_today(timezone_offset_minutes)
    start = today - timedelta(days=364)
    first = db.scalar(select(func.min(DailyVisit.visit_date)).where(DailyVisit.user_id == user.id))
    visits = set(db.scalars(select(DailyVisit.visit_date).where(
        DailyVisit.user_id == user.id, DailyVisit.visit_date >= start, DailyVisit.visit_date <= today)).all())
    days = []
    for i in range(365):
        day = start + timedelta(days=i)
        state = "present" if day in visits else "untracked" if first is None or day < first else "absent"
        days.append({"date": day.isoformat(), "state": state})
    streak = 0
    cursor = today if today in visits else today - timedelta(days=1)
    while cursor in visits:
        streak += 1
        cursor -= timedelta(days=1)
    return {"today": today.isoformat(), "tracking_since": first.isoformat() if first else None,
            "days": days, "last_seven": days[-7:], "current_streak": streak, "year_days": len(visits)}


@router.get("/attendance/calendar")
def attendance_calendar(timezone_offset_minutes: int = Query(ge=-840, le=840), year: int | None = Query(default=None, ge=2000, le=2100),
                        user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today = local_today(timezone_offset_minutes)
    year = year or today.year
    if year > today.year:
        raise HTTPException(status_code=422, detail="Choose the current year or an earlier year.")
    first = db.scalar(select(func.min(DailyVisit.visit_date)).where(DailyVisit.user_id == user.id))
    start, end = date(year, 1, 1), date(year + 1, 1, 1)
    visits = set(db.scalars(select(DailyVisit.visit_date).where(
        DailyVisit.user_id == user.id, DailyVisit.visit_date >= start, DailyVisit.visit_date < end)).all())
    days = []
    cursor = start
    while cursor < end:
        state = ("future" if cursor > today else "present" if cursor in visits else
                 "untracked" if first is None or cursor < first else "absent")
        days.append({"date": cursor.isoformat(), "state": state})
        cursor += timedelta(days=1)
    earliest = min(first.year if first else today.year, today.year - 1)
    return {"year": year, "years": list(range(today.year, max(2000, earliest) - 1, -1)),
            "days": days, "year_days": len(visits), "today": today.isoformat()}


@router.get("/summary")
def dashboard_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dsa_solved = db.scalar(select(func.count(PracticeActivity.id)).where(PracticeActivity.user_id == user.id, PracticeActivity.activity_type == "dsa")) or 0
    jobs_saved = db.scalar(select(func.count(SavedJob.id)).where(SavedJob.user_id == user.id, SavedJob.status == "saved")) or 0
    jobs_applied = db.scalar(select(func.count(SavedJob.id)).where(SavedJob.user_id == user.id, SavedJob.status.in_(["applied", "interviewing", "offer", "rejected"]))) or 0
    interviews_completed = db.scalar(select(func.count(InterviewSession.id)).where(InterviewSession.user_id == user.id, InterviewSession.status == "completed")) or 0
    activities = db.scalars(select(PracticeActivity).where(PracticeActivity.user_id == user.id).order_by(PracticeActivity.completed_at.desc()).limit(8)).all()
    latest_resume = db.scalar(select(PracticeActivity).where(PracticeActivity.user_id == user.id, PracticeActivity.activity_type == "resume").order_by(PracticeActivity.completed_at.desc()))
    interviews = db.scalars(select(InterviewSession).where(InterviewSession.user_id == user.id, InterviewSession.status == "completed")).all()
    scores = [(turn.get("feedback") or {}).get("score") for session in interviews for turn in (session.turns or []) if (turn.get("feedback") or {}).get("score")]
    week_start = datetime.now(timezone.utc) - timedelta(days=7)
    week_activities = db.scalars(select(PracticeActivity).where(PracticeActivity.user_id == user.id, PracticeActivity.completed_at >= week_start)).all()
    return {
        "user": {"id": user.id, "name": user.name, "target_role": user.target_role, "preferred_location": user.preferred_location, "coding_level": user.coding_level},
        "metrics": {"dsa_solved": dsa_solved, "jobs_saved": jobs_saved, "jobs_applied": jobs_applied, "interviews_completed": interviews_completed, "average_interview_score": round(sum(scores) / len(scores), 1) if scores else None, "latest_resume_score": (latest_resume.metadata_json or {}).get("score") if latest_resume else None},
        "weekly_activity": [{"day": (datetime.now(timezone.utc) - timedelta(days=6 - i)).strftime("%a"), "count": sum(1 for activity in week_activities if activity.completed_at.date() == (datetime.now(timezone.utc) - timedelta(days=6 - i)).date())} for i in range(7)],
        "recent_activities": [{"type": activity.activity_type, "title": activity.title, "completed_at": activity.completed_at} for activity in activities],
    }
