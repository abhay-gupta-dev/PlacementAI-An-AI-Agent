import re

SKILLS = (
    "Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "SQL", "React", "Node.js",
    "FastAPI", "Django", "Spring", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Docker",
    "Kubernetes", "AWS", "Azure", "GCP", "Git", "Linux", "REST", "GraphQL", "HTML",
    "CSS", "Excel", "Tableau", "Power BI", "Pandas", "NumPy", "TensorFlow", "PyTorch",
    "Data Structures", "Algorithms", "Machine Learning", "CI/CD", "Testing",
)
SECTIONS = {
    "contact": r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",
    "education": r"\b(education|academic|university|college)\b",
    "experience": r"\b(experience|employment|internship|internships)\b",
    "projects": r"\b(projects?|portfolio)\b",
    "skills": r"\b(skills|technologies|technical competencies)\b",
}


def contains_term(text: str, term: str) -> bool:
    return bool(re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, re.IGNORECASE))


def analyze_ats(text: str, job_description: str = "") -> dict:
    sections = {name: bool(re.search(pattern, text, re.IGNORECASE)) for name, pattern in SECTIONS.items()}
    requested = [skill for skill in SKILLS if contains_term(job_description, skill)]
    matched = [skill for skill in requested if contains_term(text, skill)]
    missing = [skill for skill in requested if skill not in matched]
    achievements = len(re.findall(r"\b\d+(?:\.\d+)?\s*(?:%|percent\b|users\b|clients\b|hours\b|projects\b|x\b)", text, re.IGNORECASE))
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    bullets = sum(bool(re.match(r"^[•●▪‣*\-]", line)) for line in lines)
    structure = sum(sections.values()) * 7
    evidence = min(achievements, 4) * 5
    readability = (5 if len(text.split()) >= 100 else 0) + (5 if len(lines) >= 8 else 0) + (5 if bullets else 0)
    skill_points = round(30 * len(matched) / len(requested)) if requested else None
    components = [
        {"name": "Section signals", "points": structure, "maximum": 35},
        {"name": "Measurable evidence", "points": evidence, "maximum": 20},
        {"name": "Text readability signals", "points": readability, "maximum": 15},
    ]
    if skill_points is not None:
        components.append({"name": "Job skill overlap", "points": skill_points, "maximum": 30})
    maximum = sum(item["maximum"] for item in components)
    score = round(100 * sum(item["points"] for item in components) / maximum)
    suggestions = [f"Consider adding a clear {name} section if applicable." for name, present in sections.items() if not present]
    if not achievements:
        suggestions.append("Include measurable results where you can substantiate them.")
    if missing:
        suggestions.append("Review the missing job skills and include only those you genuinely possess.")
    if not requested:
        suggestions.append("Add a job description with specific skills to measure job alignment.")
    return {
        "score": score, "label": "Estimated ATS-style compatibility",
        "components": components, "available_points": maximum, "sections": sections,
        "matched_skills": matched, "missing_skills": missing, "suggestions": suggestions,
        "job_match_available": bool(requested),
    }
