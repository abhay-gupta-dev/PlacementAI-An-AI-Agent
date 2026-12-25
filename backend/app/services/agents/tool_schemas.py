"""Typed inputs for placement tools."""
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Difficulty = Literal["Easy", "Medium", "Hard"]
Language = Literal["python", "java", "c", "cpp", "csharp"]
InterviewType = Literal["technical", "behavioral", "mixed"]


class Arguments(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Empty(Arguments):
    pass


class Notes(Arguments):
    keyword: str = Field(default="", max_length=100)


class Jobs(Arguments):
    keyword: str = Field(default="software", min_length=1, max_length=100)
    location: str = Field(default="", max_length=100)
    experience_level: Literal["", "entry", "mid", "senior"] = ""
    employment_type: Literal["any", "internship"] = "any"
    remote: bool = False
    limit: int = Field(default=5, ge=1, le=20)


class ResumeJobs(Arguments):
    document_id: int | None = Field(default=None, ge=1)
    role: str = Field(default="", max_length=100)
    location: str = Field(default="", max_length=100)
    limit: int = Field(default=5, ge=1, le=20)


class Coding(Arguments):
    topic: str = Field(default="", max_length=80)
    difficulty: Difficulty | None = None
    limit: int = Field(default=3, ge=1, le=20)


class Platforms(Arguments):
    purpose: Literal["general", "interviews", "competitive", "languages", "algorithms"] = "general"
    limit: int = Field(default=10, ge=1, le=12)
    name: str = Field(default="", max_length=80)


class Resources(Arguments):
    query: str = Field(min_length=2, max_length=300)
    kind: Literal["any", "website", "channel"] = "any"
    limit: int = Field(default=6, ge=1, le=12)


class RunCode(Arguments):
    language: Language
    source_code: str = Field(min_length=1, max_length=50000)
    stdin: str = Field(default="", max_length=10000)


class SubmitCode(Arguments):
    question_id: str = Field(min_length=2, max_length=120)
    language: Language
    source_code: str = Field(min_length=1, max_length=50000)


class Aptitude(Arguments):
    topic: str = Field(default="", max_length=80)
    difficulty: Difficulty | None = None
    limit: int = Field(default=3, ge=1, le=20)


class Answer(Arguments):
    question_id: int = Field(ge=1)
    selected_answer: int = Field(ge=0, le=9)


class Recommendation(Arguments):
    focus_area: Literal["any", "coding", "aptitude", "interviews"] = "any"
    available_minutes: int = Field(default=60, ge=10, le=480)
    difficulty: Difficulty | None = None


class StudyPlan(Arguments):
    goal: str = Field(min_length=2, max_length=160)
    duration_days: int = Field(default=7, ge=1, le=90)
    available_hours_per_day: float = Field(default=2, ge=0.5, le=12)
    focus_areas: list[Literal["coding", "aptitude", "cs", "interviews", "projects"]] = Field(default_factory=lambda: ["coding", "cs", "interviews"], min_length=1, max_length=5)


class Resume(Arguments):
    document_id: int | None = Field(default=None, ge=1)
    target_role: str = Field(default="Software Engineer", max_length=160)
    job_description: str = Field(default="", max_length=12000)


class Company(Arguments):
    company_name: str = Field(min_length=2, max_length=100)
    role: str = Field(min_length=2, max_length=160)


class StartInterview(Arguments):
    interview_type: InterviewType = "technical"
    target_role: str = Field(default="Software Engineer", min_length=2, max_length=160)
    difficulty: Difficulty = "Medium"


class InterviewAnswer(Arguments):
    session_id: int = Field(ge=1)
    answer: str = Field(min_length=20, max_length=8000)


class Goal(Arguments):
    goal: str = Field(min_length=2, max_length=240)
    target_role: str = Field(min_length=2, max_length=160)
    target_date: date | None = None
    priority: Literal["low", "medium", "high"] = "medium"
