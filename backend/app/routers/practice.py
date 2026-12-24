from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.data.problems import LANGUAGES, PROBLEMS, public_problem
from app.database.connection import get_db
from app.models.practice import PracticeActivity
from app.models.submission import PracticeSubmission
from app.models.user import User
from app.routers.auth import get_current_user
from app.services.code_runner import run_cases

router = APIRouter(prefix="/practice", tags=["coding practice"])


class CodeSubmission(BaseModel):
    problem_slug: str = Field(min_length=2, max_length=120)
    language: Literal["python", "cpp", "java", "c", "csharp"]
    source_code: str = Field(min_length=1, max_length=50000)
    mode: Literal["run", "submit"] = "run"
    custom_input: str | None = Field(default=None, max_length=10000)


@router.get("/languages")
def list_languages():
    return [{"id": key, "label": value["label"], "monaco": value["monaco"]} for key, value in LANGUAGES.items()]


@router.get("/problems")
def list_problems(topic: str | None = Query(default=None, max_length=80), difficulty: str | None = Query(default=None, pattern="^(Easy|Medium|Hard)$"), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    completed = set(db.scalars(select(PracticeActivity.activity_key).where(PracticeActivity.user_id == user.id, PracticeActivity.activity_type == "dsa")).all())
    problems = [item for item in PROBLEMS if (not topic or item["topic"].lower() == topic.lower()) and (not difficulty or item["difficulty"] == difficulty)]
    return {"count": len(problems), "completed": sum(1 for item in PROBLEMS if item["slug"] in completed), "topics": sorted({item["topic"] for item in PROBLEMS}), "problems": [{"slug": item["slug"], "title": item["title"], "topic": item["topic"], "difficulty": item["difficulty"], "tags": item["tags"], "completed": item["slug"] in completed} for item in problems]}


@router.get("/problems/{slug}")
def get_problem(slug: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    problem = next((item for item in PROBLEMS if item["slug"] == slug), None)
    if not problem:
        raise HTTPException(status_code=404, detail="Practice question not found")
    result = public_problem(problem)
    result["completed"] = db.scalar(select(PracticeActivity.id).where(PracticeActivity.user_id == user.id, PracticeActivity.activity_key == slug, PracticeActivity.activity_type == "dsa")) is not None
    return result


@router.post("/submit", status_code=status.HTTP_201_CREATED)
async def submit_code(payload: CodeSubmission, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    problem = next((item for item in PROBLEMS if item["slug"] == payload.problem_slug), None)
    if not problem:
        raise HTTPException(status_code=404, detail="Practice question not found")
    code_bytes = payload.source_code.encode("utf-8")
    if len(code_bytes) > settings.max_code_bytes:
        raise HTTPException(status_code=413, detail=f"Code is too large. Maximum is {settings.max_code_bytes} bytes.")
    recent_count = db.scalar(select(func.count(PracticeSubmission.id)).where(PracticeSubmission.user_id == user.id, PracticeSubmission.created_at >= datetime.now(timezone.utc) - timedelta(minutes=1))) or 0
    if recent_count >= 8:
        raise HTTPException(status_code=429, detail="You have made several submissions in the last minute. Wait briefly and try again.")
    if payload.mode == "run" and payload.custom_input is not None:
        tests = [{"stdin": payload.custom_input, "expected": None, "hidden": False}]
    else:
        tests = ([{"stdin": example["input"], "expected": example["output"], "hidden": False} for example in problem["examples"]] if payload.mode == "run" else problem["tests"])
    results = await run_cases(payload.source_code, payload.language, tests, problem["time_limit"], problem["memory_limit"])
    passed = sum(1 for result in results if result["verdict"] == "accepted")
    if payload.mode == "run" and passed == len(tests):
        verdict = "completed" if payload.custom_input is not None else "samples_passed"
    elif passed == len(tests):
        verdict = "accepted"
    else:
        verdict = next((result["verdict"] for result in results if result["verdict"] != "accepted"), "wrong_answer")
    runtime_values = [result["runtime_ms"] for result in results if result.get("runtime_ms") is not None]
    submission = PracticeSubmission(user_id=user.id, problem_slug=problem["slug"], language=payload.language, source_code=payload.source_code, verdict=verdict, passed_tests=passed, total_tests=len(tests), runtime_ms=max(runtime_values) if runtime_values else None)
    db.add(submission)
    if payload.mode == "submit" and verdict == "accepted":
        completed = db.scalar(select(PracticeActivity).where(PracticeActivity.user_id == user.id, PracticeActivity.activity_key == problem["slug"], PracticeActivity.activity_type == "dsa"))
        if not completed:
            db.add(PracticeActivity(user_id=user.id, activity_key=problem["slug"], activity_type="dsa", title=problem["title"], metadata_json={"language": payload.language, "source": "PlacementAI original question"}))
    db.commit()
    db.refresh(submission)
    visible_results = []
    for index, result in enumerate(results):
        test = tests[index]
        visible = not test.get("hidden", False)
        visible_results.append({"case": index + 1, "hidden": not visible, "verdict": result["verdict"], "input": test["stdin"] if visible else None, "expected": test["expected"] if visible else None, "stdout": result["stdout"] if visible else None, "stderr": result["stderr"] if visible else None, "runtime_ms": result.get("runtime_ms"), "memory_kb": result.get("memory_kb")})
    memory_values = [result["memory_kb"] for result in results if result.get("memory_kb") is not None]
    return {"id": submission.id, "problem_slug": submission.problem_slug, "language": submission.language, "mode": payload.mode, "verdict": verdict, "passed_tests": passed, "total_tests": len(tests), "runtime_ms": submission.runtime_ms, "memory_kb": max(memory_values) if memory_values else None, "results": visible_results}


@router.get("/submissions")
def list_submissions(user: User = Depends(get_current_user), db: Session = Depends(get_db), limit: int = Query(default=30, ge=1, le=100)):
    rows = db.scalars(select(PracticeSubmission).where(PracticeSubmission.user_id == user.id).order_by(PracticeSubmission.created_at.desc()).limit(limit)).all()
    return [{"id": row.id, "problem_slug": row.problem_slug, "language": row.language, "verdict": row.verdict, "passed_tests": row.passed_tests, "total_tests": row.total_tests, "runtime_ms": row.runtime_ms, "created_at": row.created_at} for row in rows]


@router.get("/submissions/{submission_id}")
def get_submission(submission_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.scalar(select(PracticeSubmission).where(PracticeSubmission.id == submission_id, PracticeSubmission.user_id == user.id))
    if not row:
        raise HTTPException(status_code=404, detail="Submission not found")
    return {"id": row.id, "problem_slug": row.problem_slug, "language": row.language, "source_code": row.source_code, "verdict": row.verdict, "passed_tests": row.passed_tests, "total_tests": row.total_tests, "runtime_ms": row.runtime_ms, "created_at": row.created_at}
