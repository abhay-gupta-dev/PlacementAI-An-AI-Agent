"""Placement tool handlers backed by the application's existing services."""
import json
import time
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select

from app.data.problems import PROBLEMS
from app.models.goal import UserGoal
from app.models.interview import InterviewSession
from app.models.practice import PracticeActivity
from app.models.roadmap import RoadmapPlan
from app.models.submission import PracticeSubmission
from app.models.workspace_media import AssistantDocument
from app.services.agents import tool_schemas as s
from app.services.agents.coding_platforms import coding_platforms
from app.services.agents.career_resources import resource_links
from app.services.jobs.aggregator import search_jobs
from app.services.resume_ats import analyze_ats

APTITUDE = json.loads((Path(__file__).resolve().parents[2] / "data" / "aptitude_questions.json").read_text(encoding="utf-8"))
# Curated labels for the small existing question bank.
APTITUDE_LEVELS = ["Easy", "Easy", "Easy", "Easy", "Medium", "Easy", "Easy", "Easy",
                   "Easy", "Easy", "Easy", "Easy", "Easy", "Easy", "Easy", "Easy",
                   "Easy", "Easy", "Easy", "Easy", "Easy", "Easy", "Easy", "Easy"]
PROBLEM_BY_ID = {p["slug"]: p for p in PROBLEMS}
_RUN_TIMES = {}


def fail(code, message):
    return {"success": False, "error_code": code, "message": message}


async def career_resources(args, context):
    return {"resources": resource_links(args.query, args.kind, args.limit)}


async def jobs(a, ctx):
    found = await search_jobs(a.keyword, a.location, a.remote, a.employment_type == "internship",
                              a.experience_level, page_size=a.limit)
    fields = ("title", "company", "location", "employment_type", "experience_level",
              "description", "job_url", "provider", "published_date", "remote_status")
    return {"jobs": [{k: (str(row[k])[:600] if k == "description" else row[k])
                      for k in fields if row.get(k) is not None} for row in found["results"]],
            "notes": found["notes"], "sources": found["sources"]}


async def resume_jobs(a, ctx):
    from app.services.jobs.resume_matching import match_resume_jobs, role_from
    document_id = a.document_id or ctx.get("resume_document_id")
    query = select(AssistantDocument).where(AssistantDocument.user_id == ctx["user"].id)
    if document_id:
        query = query.where(AssistantDocument.id == document_id)
    else:
        query = query.where(AssistantDocument.name.ilike("%resume%") | AssistantDocument.name.ilike("%cv%")).order_by(AssistantDocument.created_at.desc())
    doc = ctx["db"].scalar(query)
    if not doc:
        return fail("NOT_FOUND", "Attach your resume in the assistant to match jobs.")
    resume_text = "\n".join(doc.chunks or [])
    role = a.role or role_from(resume_text[:3000]) or ctx["user"].target_role
    location = a.location or ctx["user"].preferred_location or ""
    junior = ctx["user"].experience_level in ("student", "fresher", "internship")
    rows, notes = await match_resume_jobs(resume_text, role, location, junior, a.limit)
    fields = ("title", "company", "location", "job_url", "provider", "published_date", "matched_skills", "location_match")
    return {"jobs": [{key: row[key] for key in fields if key in row} for row in rows],
            "match_role": role, "preferred_location": location, "notes": notes,
            "match_note": "Ranked by role and skills found in the resume. Check each listing for eligibility."}


def coding_rows(a, limit):
    term = a.topic.casefold().strip()
    return [{"slug": p["slug"], "title": p["title"], "difficulty": p["difficulty"], "topic": p["topic"],
             "statement": p["statement"], "constraints": p.get("constraints", ""),
             "examples": p.get("examples", [])[:2]}
            for p in PROBLEMS if (not a.difficulty or p["difficulty"] == a.difficulty)
            and (not term or term in " ".join([p["topic"], *p["tags"]]).casefold())][:limit]


async def coding(a, ctx):
    return {"questions": coding_rows(a, a.limit)}


async def run_code(a, ctx):
    from app.core.config import settings
    from app.services.code_runner import run_cases
    if not settings.judge0_base_url:
        return fail("SERVICE_UNAVAILABLE", "The code runner is not configured.")
    if len(a.source_code.encode("utf-8")) > settings.max_code_bytes:
        return fail("INVALID_ARGUMENTS", "Source code exceeds the configured size limit.")
    uid = ctx["user"].id
    now = time.monotonic()
    recent = [t for t in _RUN_TIMES.get(uid, []) if now - t < 60]
    if len(recent) >= 8:
        return fail("RATE_LIMIT", "Too many code runs. Wait a minute before retrying.")
    if len(_RUN_TIMES) >= 1024 and uid not in _RUN_TIMES:
        _RUN_TIMES.clear()
    _RUN_TIMES[uid] = [*recent, now]
    result = await run_cases(a.source_code, a.language, [{"stdin": a.stdin, "expected": None}], 2, 128000)
    return {"execution": result[0] if result else None}


async def submit_code(a, ctx):
    from app.routers.practice import CodeSubmission, submit_code as submit
    if a.question_id not in PROBLEM_BY_ID:
        return fail("NOT_FOUND", "Coding question not found.")
    result = await submit(CodeSubmission(problem_slug=a.question_id, language=a.language,
        source_code=a.source_code, mode="submit"), ctx["user"], ctx["db"])
    return {k: result.get(k) for k in ("id", "verdict", "passed_tests", "total_tests", "runtime_ms", "memory_kb")}


def aptitude_rows(a, limit):
    term = a.topic.casefold().strip()
    return [{"question_id": i + 1, "question": q["question"], "category": q["category"],
             "difficulty": APTITUDE_LEVELS[i], "options": q["options"]}
            for i, q in enumerate(APTITUDE)
            if (not term or term in (q["category"] + " " + q["question"]).casefold())
            and (not a.difficulty or APTITUDE_LEVELS[i] == a.difficulty)][:limit]


async def aptitude(a, ctx):
    return {"aptitude": aptitude_rows(a, a.limit)}


async def evaluate_aptitude(a, ctx):
    if not 1 <= a.question_id <= len(APTITUDE):
        return fail("NOT_FOUND", "Aptitude question not found.")
    q = APTITUDE[a.question_id - 1]
    if a.selected_answer >= len(q["options"]):
        return fail("INVALID_ARGUMENTS", "Select an available option.")
    correct = a.selected_answer == q["answer"]
    db = ctx["db"]
    key = "aptitude:" + str(a.question_id)
    row = db.scalar(select(PracticeActivity).where(PracticeActivity.user_id == ctx["user"].id,
                                                   PracticeActivity.activity_key == key))
    if not row:
        row = PracticeActivity(user_id=ctx["user"].id, activity_key=key, activity_type="aptitude",
                               title=q["category"] + " practice")
        db.add(row)
    row.metadata_json = {"correct": correct, "topic": q["category"]}
    row.completed_at = datetime.now(timezone.utc)
    db.commit()
    return {"evaluation": {"correct": correct, "correct_answer": q["options"][q["answer"]],
                           "explanation": q["explanation"], "saved": True}}


def progress_data(ctx):
    db, uid = ctx["db"], ctx["user"].id
    activities = db.scalars(select(PracticeActivity).where(PracticeActivity.user_id == uid)
                            .order_by(PracticeActivity.completed_at.desc()).limit(500)).all()
    submissions = db.execute(select(PracticeSubmission.problem_slug, PracticeSubmission.verdict)
                             .where(PracticeSubmission.user_id == uid).order_by(PracticeSubmission.created_at.desc()).limit(200)).all()
    interviews = db.scalars(select(InterviewSession).where(InterviewSession.user_id == uid)
                            .order_by(InterviewSession.started_at.desc()).limit(30)).all()
    counts = Counter(row.activity_type for row in activities)
    topics = defaultdict(list)
    for slug, verdict in submissions:
        if slug in PROBLEM_BY_ID:
            topics[PROBLEM_BY_ID[slug]["topic"]].append(verdict == "accepted")
    aptitude_rows_saved = [row for row in activities if row.activity_type == "aptitude"]
    for row in aptitude_rows_saved:
        meta = row.metadata_json or {}
        if isinstance(meta.get("correct"), bool):
            topics[meta.get("topic", "Aptitude")].append(meta["correct"])
    interview_scores = defaultdict(list)
    for session in interviews:
        for turn in session.turns or []:
            score = (turn.get("feedback") or {}).get("score")
            if isinstance(score, (int, float)) and 1 <= score <= 10:
                interview_scores[turn.get("focus") or session.interview_type].append(score)
    goals = db.scalars(select(UserGoal).where(UserGoal.user_id == uid).order_by(UserGoal.created_at.desc()).limit(10)).all()
    return {"completed_by_type": dict(counts), "coding_submissions_sampled": len(submissions),
            "activity_sample_limit": 500,
            "goals": [{"goal": g.goal, "target_role": g.target_role, "target_date": g.target_date, "priority": g.priority} for g in goals],
            "interview_topic_scores": {k: {"count": len(v), "average": round(sum(v) / len(v), 1)} for k, v in interview_scores.items()},
            "coding_acceptance_rate": round(100 * sum(v == "accepted" for _, v in submissions) / len(submissions), 1) if submissions else None,
            "interview_sessions": len(interviews), "completed_interviews": sum(i.status == "completed" for i in interviews),
            "topic_metrics": {k: {"attempts": len(v), "correct": sum(v)} for k, v in topics.items()},
            "recent_activity": [{"title": r.title, "type": r.activity_type, "at": r.completed_at.isoformat()} for r in activities[:10]]}


async def progress(a, ctx):
    return {"progress": progress_data(ctx)}


async def weak_topics(a, ctx):
    progress = progress_data(ctx)
    metrics = progress["topic_metrics"]
    weak = [{"topic": k, **v, "accuracy": round(v["correct"] / v["attempts"], 2)}
            for k, v in metrics.items() if v["attempts"] >= 2 and v["correct"] / v["attempts"] < .75]
    weak.sort(key=lambda x: x["accuracy"])
    for topic, scores in progress["interview_topic_scores"].items():
        if scores["count"] >= 2 and scores["average"] < 6:
            weak.append({"topic": topic, "attempts": scores["count"], "average_score_out_of_10": scores["average"],
                         "source": "interview feedback"})
    return {"weak_topics": weak[:10], "note": "Based on recorded attempts; topics need at least two attempts." if weak else
            "No topics meet the low-accuracy threshold with at least two recorded attempts."}


async def recommend(a, ctx):
    weak = (await weak_topics(s.Empty(), ctx))["weak_topics"]
    topic = weak[0]["topic"] if weak else ""
    rows = coding_rows(s.Coding(topic=topic, difficulty=a.difficulty, limit=3), 3) if a.focus_area in ("any", "coding") else []
    if not rows and a.focus_area in ("any", "coding"):
        rows = coding_rows(s.Coding(difficulty=a.difficulty, limit=3), 3)
    apt = aptitude_rows(s.Aptitude(limit=2), 2) if a.focus_area in ("any", "aptitude") else []
    return {"recommendations": {"coding": rows, "aptitude": apt, "minutes": a.available_minutes,
            "basis": "Recorded weak topics where matching questions exist; otherwise general practice.",
            "interviews": "Practice a structured mock interview." if a.focus_area == "interviews" else None}}


async def study_plan(a, ctx):
    weak = (await weak_topics(s.Empty(), ctx))["weak_topics"]
    topics = {"coding": ["Arrays and hashing", "Stacks and queues", "Trees and graphs", "Dynamic programming"],
              "aptitude": ["Percentages and ratios", "Logical reasoning", "Probability", "Verbal ability"],
              "cs": ["OOP", "DBMS and SQL", "Operating systems", "Computer networks"],
              "interviews": ["Introduction", "Technical explanations", "Project discussion", "Behavioral practice"],
              "projects": ["Project planning", "Implementation", "Testing", "Project explanation"]}
    days = []
    minutes = round(a.available_hours_per_day * 60)
    for day in range(a.duration_days):
        areas = list(dict.fromkeys(a.focus_areas))
        area = areas[day % len(areas)]
        topic = topics[area][(day // len(areas)) % len(topics[area])]
        if day == 0 and weak and area == "coding":
            topic = weak[0]["topic"]
        days.append({"day": day + 1, "focus": area, "topic": topic, "minutes": minutes,
                     "target": "Review concepts, complete a practice task, and record mistakes."})
    result = {"goal": a.goal, "days": days, "persisted": False}
    if ctx.get("confirmed"):
        weeks = []
        for start in range(0, len(days), 7):
            group = days[start:start + 7]
            weeks.append({"week": len(weeks) + 1, "focus": ", ".join(dict.fromkeys(d["focus"] for d in group)),
                          "tasks": ["Day {}: {} ({} min)".format(d["day"], d["topic"], d["minutes"]) for d in group],
                          "outcome": "Complete the scheduled practice and review mistakes."})
        plan = RoadmapPlan(user_id=ctx["user"].id, target_role=a.goal, weeks=len(weeks),
                           hours_per_week=round(a.available_hours_per_day * 7),
                           plan_json={"summary": "Placement study plan for " + a.goal, "weeks": weeks, "completed_tasks": []})
        ctx["db"].add(plan)
        ctx["db"].commit()
        ctx["db"].refresh(plan)
        result.update(persisted=True, roadmap_id=plan.id)
    return {"study_plan": result}


async def resume(a, ctx):
    query = select(AssistantDocument).where(AssistantDocument.user_id == ctx["user"].id)
    if a.document_id is not None:
        query = query.where(AssistantDocument.id == a.document_id)
    else:
        query = query.where(AssistantDocument.name.ilike("%resume%")).order_by(AssistantDocument.created_at.desc()).limit(1)
    doc = ctx["db"].scalar(query)
    if not doc:
        return fail("SERVICE_UNAVAILABLE", "Upload and select a resume document in the assistant first. Existing resume checks retain only scores.")
    chunks = doc.chunks or []
    # Chunks overlap by 180 characters in the document library.
    text = chunks[0] if chunks else ""
    for chunk in chunks[1:]:
        text += chunk[180:]
    return {"resume_analysis": {**analyze_ats(text, a.job_description), "target_role": a.target_role,
            "document_id": doc.id, "note": "Rule-based ATS-style estimate; not an official ATS score."}}


async def company(a, ctx):
    role = a.role.casefold()
    topics = ["Data structures and algorithms", "OOP", "DBMS and SQL", "Operating systems", "Computer networks"]
    if any(word in role for word in ("analyst", "data", "ml")):
        topics += ["Statistics", "Data analysis", "Python"]
    elif any(word in role for word in ("full", "web", "front")):
        topics += ["JavaScript", "React", "HTTP and APIs"]
    return {"company_preparation": {"company": a.company_name, "role": a.role, "topics": topics,
            "practice": ["Solve timed coding exercises", "Explain a project and its trade-offs", "Practice behavioral answers"],
            "source": "General role-based guidance from the placement curriculum",
            "limitations": "Current company hiring rounds and eligibility have not been verified."}}


async def start_interview(a, ctx):
    from app.routers.interview import StartInterview, start_interview as start
    return {"interview": await start(StartInterview(target_role=a.target_role, interview_type=a.interview_type),
                                     ctx["user"], ctx["db"]),
            "note": "The existing interview plan does not vary by difficulty."}


async def evaluate_interview(a, ctx):
    from app.routers.interview import SubmitAnswer, answer_interview
    return {"interview_evaluation": await answer_interview(a.session_id, SubmitAnswer(answer=a.answer), ctx["user"], ctx["db"])}


async def save_goal(a, ctx):
    db, uid = ctx["db"], ctx["user"].id
    existing = db.scalar(select(UserGoal).where(UserGoal.user_id == uid, UserGoal.goal == a.goal,
                                                 UserGoal.target_role == a.target_role, UserGoal.target_date == a.target_date))
    if existing:
        return {"goal": {"id": existing.id, "goal": existing.goal, "status": "already saved"}}
    row = UserGoal(user_id=uid, **a.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"goal": {"id": row.id, "goal": row.goal, "status": "saved"}}


async def notes(a, ctx):
    from app.models.shared_note import SharedNote
    term = "%" + a.keyword + "%"
    rows = ctx["db"].execute(select(SharedNote.id, SharedNote.title, SharedNote.subject)
        .where(SharedNote.title.ilike(term) | SharedNote.subject.ilike(term))
        .order_by(SharedNote.created_at.desc()).limit(8)).all()
    return {"shared_notes": [dict(row._mapping) for row in rows]}
