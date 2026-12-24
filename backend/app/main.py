from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.routers import assistant, auth, catalog, dashboard, discovery, interview, jobs, modules, practice, profile, resume, shared_notes
from app.database.connection import engine

app = FastAPI(title=settings.app_name, version="0.2.0", description="Placement preparation workspace API", debug=settings.debug)
app.add_middleware(CORSMiddleware, allow_origins=settings.frontend_origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(dashboard.router, prefix=settings.api_v1_prefix)
app.include_router(modules.router, prefix=settings.api_v1_prefix)
app.include_router(jobs.router, prefix=settings.api_v1_prefix)
app.include_router(discovery.router, prefix=settings.api_v1_prefix)
app.include_router(resume.router, prefix=settings.api_v1_prefix)
app.include_router(interview.router, prefix=settings.api_v1_prefix)
app.include_router(practice.router, prefix=settings.api_v1_prefix)
app.include_router(profile.router, prefix=settings.api_v1_prefix)
app.include_router(catalog.router, prefix=settings.api_v1_prefix)
app.include_router(assistant.router, prefix=settings.api_v1_prefix)
app.include_router(shared_notes.router, prefix=settings.api_v1_prefix)


@app.get("/health", tags=["system"])
def health_check():
    return {"status": "ok", "service": settings.app_name}


@app.get("/ready", tags=["system"])
def readiness_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Database is unavailable.") from exc
    return {"status": "ready", "service": settings.app_name, "database": "available"}


@app.get(f"{settings.api_v1_prefix}/system/capabilities", tags=["system"])
def capabilities():
    return {"ai_analysis": bool(settings.groq_api_key),
            "india_job_search": False,
            "remote_jobs": any((settings.remotive_enabled, settings.jobicy_enabled, settings.arbeitnow_enabled)),
            "job_providers": [name for name, enabled in (
                ("Remotive", settings.remotive_enabled), ("Jobicy", settings.jobicy_enabled),
                ("Arbeitnow", settings.arbeitnow_enabled), ("Greenhouse", settings.greenhouse_enabled),
                ("Lever", settings.lever_enabled)) if enabled],
            "resume_upload": True, "mock_interviews": True, "code_runner": bool(settings.judge0_base_url),
            "coding_languages": list(settings.judge0_language_ids)}
