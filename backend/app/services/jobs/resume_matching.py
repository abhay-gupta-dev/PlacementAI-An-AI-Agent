"""Rank published job listings against a supplied resume."""
import re

from app.services.jobs.aggregator import search_jobs
from app.services.resume_ats import SKILLS, contains_term

ROLE_PATTERNS = [
    ("Data Analyst", r"data analyst|business intelligence analyst|bi analyst", ("data analyst", "business intelligence", "bi analyst")),
    ("Data Scientist", r"data scientist|applied scientist", ("data scientist", "applied scientist")),
    ("Machine Learning Engineer", r"machine learning engineer|ml engineer|ai engineer", ("machine learning", "ml engineer", "ai engineer")),
    ("Frontend Engineer", r"front[ -]?end (?:engineer|developer)", ("frontend", "front end", "front-end")),
    ("Backend Engineer", r"back[ -]?end (?:engineer|developer)", ("backend", "back end", "back-end")),
    ("Full Stack Engineer", r"full[ -]?stack (?:engineer|developer)", ("full stack", "full-stack", "fullstack")),
    ("Software Engineer", r"software (?:engineer|developer)|\bsde\b", ("software engineer", "software developer", "development engineer", "sde")),
    ("Business Analyst", r"business analyst", ("business analyst",)),
    ("Product Manager", r"product manager", ("product manager", "product management")),
    ("DevOps Engineer", r"devops engineer|cloud engineer", ("devops", "cloud engineer")),
]


def role_from(text):
    for role, pattern, _ in ROLE_PATTERNS:
        if re.search(pattern, text, re.I):
            return role
    return ""


def wants_resume_jobs(message):
    text = message.lower()
    return bool(re.search(r"\b(jobs?|openings?|vacancies|internships?|roles?)\b", text) and
                re.search(r"\b(find|recommend|suggest|match|search|show|give|suit|suitable|based on|for me|resume|cv)\b", text))


def rank_jobs(rows, resume, role, location="", junior=False):
    skills = [skill for skill in SKILLS if contains_term(resume, skill)]
    aliases = next((terms for name, _, terms in ROLE_PATTERNS if name.casefold() == role.casefold()), (role.casefold(),))
    ranked = []
    for row in rows:
        title = (row.get("title") or "").casefold()
        if not any(alias in title for alias in aliases):
            continue
        if junior and re.search(r"\b(senior|staff|principal|lead|director|manager)\b", title):
            continue
        description = (row.get("description") or "") + " " + title
        matched = [skill for skill in skills if contains_term(description, skill)]
        place = (row.get("location") or "").casefold()
        location_match = not location or location.casefold() in place
        if location.casefold() == "india":
            location_match = any(x in place for x in ("india", "bengaluru", "bangalore", "hyderabad", "pune", "mumbai", "delhi", "chennai", "noida", "gurugram", "gurgaon", "kolkata"))
        score = len(matched) * 3 + (4 if location_match else 0)
        if junior and re.search(r"\b(junior|graduate|intern|entry|associate|trainee)\b", title):
            score += 3
        ranked.append((location_match, score, {**row, "matched_skills": matched, "location_match": location_match}))
    ranked.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return [item[2] for item in ranked]


async def match_resume_jobs(resume, role, location, junior, limit):
    found = await search_jobs(page_size=10000)
    ranked = rank_jobs(found["results"], resume, role, location, junior)
    return ranked[:limit], found["notes"]
