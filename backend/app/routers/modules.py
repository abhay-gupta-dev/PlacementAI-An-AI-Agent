import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.practice import PracticeActivity
from app.models.roadmap import RoadmapPlan
from app.models.user import User
from app.routers.auth import get_current_user
from app.services.agents.groq import generate_json

router = APIRouter(tags=["placement modules"])


class RoadmapRequest(BaseModel):
    target_role: str = Field(min_length=2, max_length=160)
    weeks: int = Field(default=8, ge=2, le=24)
    hours_per_week: int = Field(default=8, ge=1, le=40)


@router.post("/roadmap/generate")
async def generate_roadmap(payload: RoadmapRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    generated = await generate_json(
        "You are a practical software engineering placement coach. Make a realistic study plan with measurable weekly tasks and include job search and interview preparation. Do not guarantee placement.",
        f"Student target role: {payload.target_role}. Preferred location: {user.preferred_location}. Current skills: {user.skills or []}. Available study time: {payload.hours_per_week} hours/week for {payload.weeks} weeks. Return JSON {{'summary': string, 'weeks': [{{'week': integer, 'focus': string, 'tasks': [string], 'outcome': string}}]}}.",
    )
    if not isinstance(generated.get("weeks"), list) or not generated["weeks"] or not isinstance(generated.get("summary"), str):
        raise HTTPException(status_code=502, detail="The AI provider returned an incomplete roadmap. Try again.")
    plan = RoadmapPlan(user_id=user.id, target_role=payload.target_role, weeks=payload.weeks, hours_per_week=payload.hours_per_week, plan_json=generated)
    db.add(plan)
    db.add(PracticeActivity(user_id=user.id, activity_key=f"roadmap:{uuid.uuid4()}", activity_type="roadmap", title=f"Created roadmap · {payload.target_role}", metadata_json={"weeks": payload.weeks, "hours_per_week": payload.hours_per_week}))
    db.commit()
    db.refresh(plan)
    return {**generated, "id": plan.id, "target_role": plan.target_role, "plan_weeks": plan.weeks, "hours_per_week": plan.hours_per_week, "completed_tasks": []}


@router.get("/roadmap/latest")
def latest_roadmap(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = db.scalar(select(RoadmapPlan).where(RoadmapPlan.user_id == user.id).order_by(RoadmapPlan.created_at.desc()))
    if not plan:
        return None
    return {**plan.plan_json, "id": plan.id, "target_role": plan.target_role, "plan_weeks": plan.weeks, "hours_per_week": plan.hours_per_week, "completed_tasks": plan.plan_json.get("completed_tasks", [])}


class RoadmapTaskUpdate(BaseModel):
    week_index: int = Field(ge=0)
    task_index: int = Field(ge=0)
    completed: bool


@router.patch("/roadmap/{plan_id}/tasks")
def update_roadmap_task(plan_id: int, payload: RoadmapTaskUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = db.scalar(select(RoadmapPlan).where(RoadmapPlan.id == plan_id, RoadmapPlan.user_id == user.id).with_for_update())
    if not plan:
        raise HTTPException(status_code=404, detail="Roadmap not found.")
    data = dict(plan.plan_json)
    weeks = data.get("weeks", [])
    if payload.week_index >= len(weeks) or not isinstance(weeks[payload.week_index], dict):
        raise HTTPException(status_code=404, detail="Task not found.")
    tasks = weeks[payload.week_index].get("tasks", [])
    if not isinstance(tasks, list) or payload.task_index >= len(tasks):
        raise HTTPException(status_code=404, detail="Task not found.")
    key = f"{payload.week_index}:{payload.task_index}"
    completed = set(data.get("completed_tasks", []))
    if payload.completed:
        completed.add(key)
    else:
        completed.discard(key)
    data["completed_tasks"] = sorted(completed)
    plan.plan_json = data
    db.commit()
    return {"completed_tasks": data["completed_tasks"]}


@router.get("/progress")
def progress_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(PracticeActivity).where(PracticeActivity.user_id == user.id).order_by(PracticeActivity.completed_at.desc()).limit(100)).all()
    counts = {}
    for row in rows:
        counts[row.activity_type] = counts.get(row.activity_type, 0) + 1
    return {"completed_activities": len(rows), "by_type": counts, "activities": [{"type": row.activity_type, "title": row.title, "completed_at": row.completed_at} for row in rows]}

