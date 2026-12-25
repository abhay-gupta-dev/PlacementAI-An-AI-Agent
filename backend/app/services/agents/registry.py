from dataclasses import dataclass
from typing import Awaitable, Callable

from app.services.agents import placement_tools as p, tool_schemas as s


@dataclass(frozen=True)
class Tool:
    description: str
    arguments: type[s.Arguments]
    handler: Callable[..., Awaitable[dict]]
    writes: bool = False
    enabled: bool = True


REGISTRY = {
    "search_jobs": Tool("Search configured job feeds for real jobs and internships.", s.Jobs, p.jobs),
    "match_resume_jobs": Tool("Find and rank real job listings against the user's uploaded resume. Use when the user wants suitable jobs based on a resume.", s.ResumeJobs, p.resume_jobs),
    "get_coding_question": Tool("Find original placement coding questions and public examples.", s.Coding, p.coding),
    "list_coding_platforms": Tool("List coding practice platforms with direct official links, filtered by purpose or name. Use for requests for coding websites or platform recommendations.", s.Platforms, p.coding_platforms),
    "find_career_resources": Tool("Find placement, job, learning websites and YouTube channels with clickable links. Use for resource recommendations.", s.Resources, p.career_resources),
    "run_code": Tool("Run user-provided code on the configured Judge0 service with custom input.", s.RunCode, p.run_code),
    "submit_code": Tool("Evaluate and save a coding submission on the configured runner.", s.SubmitCode, p.submit_code, writes=True),
    "get_aptitude_question": Tool("Find aptitude questions without revealing answers.", s.Aptitude, p.aptitude),
    "evaluate_aptitude_answer": Tool("Check an aptitude answer and save its result.", s.Answer, p.evaluate_aptitude, writes=True),
    "get_user_progress": Tool("Read the current user's recorded preparation progress.", s.Empty, p.progress),
    "get_weak_topics": Tool("Find topics with low accuracy in recorded attempts.", s.Empty, p.weak_topics),
    "recommend_practice": Tool("Recommend practice using recorded results when available.", s.Recommendation, p.recommend),
    "create_study_plan": Tool("Generate a daily placement study schedule without saving it.", s.StudyPlan, p.study_plan),
    "analyze_resume": Tool("Review an uploaded assistant resume document using ATS-style rules.", s.Resume, p.resume),
    "get_company_preparation": Tool("Provide general role-based company preparation guidance.", s.Company, p.company),
    "start_mock_interview": Tool("Start and save a structured technical, behavioral or mixed interview.", s.StartInterview, p.start_interview, writes=True),
    "evaluate_interview_answer": Tool("Evaluate and save an answer in an active interview session.", s.InterviewAnswer, p.evaluate_interview, writes=True),
    "save_user_goal": Tool("Save a placement goal for the current user.", s.Goal, p.save_goal, writes=True),
    "search_shared_notes": Tool("Find community notes by title or subject.", s.Notes, p.notes),
}


def definition(name, tool):
    return {"type": "function", "function": {"name": name, "description": tool.description,
            "parameters": tool.arguments.model_json_schema()}}


def tool_catalog():
    return [{"name": name, "description": tool.description, "writes": tool.writes}
            for name, tool in REGISTRY.items() if tool.enabled]
