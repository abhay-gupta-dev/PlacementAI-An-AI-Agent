from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.interview import InterviewSession
from app.models.job import SavedJob
from app.models.practice import PracticeActivity
from app.models.user import User
from app.routers.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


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
