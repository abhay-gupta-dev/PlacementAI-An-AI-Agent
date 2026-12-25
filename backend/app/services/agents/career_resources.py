"""Curated career resources and clearly labelled search links."""
import re
from urllib.parse import urlencode

# Name, URL, description, kind, topics
RESOURCES = [
    ("Unstop", "https://unstop.com/jobs-and-internships", "Student jobs, internships and competitions.", "website", "placement jobs internships fresher india"),
    ("LinkedIn Jobs", "https://www.linkedin.com/jobs/", "Search jobs and connect with recruiters.", "website", "jobs careers networking"),
    ("Naukri", "https://www.naukri.com/", "India-focused job search.", "website", "jobs fresher india"),
    ("Internshala", "https://internshala.com/", "Internships and entry-level opportunities.", "website", "internships jobs students india"),
    ("Indeed", "https://www.indeed.com/", "Search jobs by role and location.", "website", "jobs careers"),
    ("Wellfound", "https://wellfound.com/jobs", "Startup job opportunities.", "website", "startup jobs careers"),
    ("LeetCode", "https://leetcode.com/problemset/", "Coding and SQL interview practice.", "website", "coding dsa sql interview practice"),
    ("GeeksforGeeks", "https://www.geeksforgeeks.org/", "Computer science explanations and practice.", "website", "coding dsa dbms aptitude interview placement"),
    ("Codeforces", "https://codeforces.com/problemset", "Competitive programming problem set.", "website", "coding competitive dsa"),
    ("CodeChef", "https://www.codechef.com/practice", "Programming practice and contests.", "website", "coding competitive dsa"),
    ("HackerRank", "https://www.hackerrank.com/", "Programming and SQL exercises.", "website", "coding sql practice interview"),
    ("IndiaBix", "https://www.indiabix.com/", "Aptitude, reasoning and verbal practice.", "website", "aptitude reasoning verbal placement"),
    ("PrepInsta", "https://prepinsta.com/", "Placement preparation and company exam guidance.", "website", "aptitude placement interview company"),
    ("NPTEL", "https://nptel.ac.in/", "Courses across computer science and engineering.", "website", "courses dbms operating systems networks ai ml"),
    ("take U forward", "https://www.youtube.com/channel/UCJskGeByzRRSvmOyZOz61ig", "Structured DSA and coding interview lessons.", "channel", "coding dsa algorithms interview placement"),
    ("freeCodeCamp.org", "https://www.youtube.com/channel/UC8butISFwT-Wl7EV0hUK0BQ", "Programming and computer science courses.", "channel", "coding programming python sql web ai ml courses"),
    ("NeetCode", "https://www.youtube.com/@NeetCode", "Coding interview problem explanations.", "channel", "coding dsa algorithms interview"),
]

TOPICS = {
    "jobs": ("job", "hiring", "career", "vacanc", "apply", "recruit"),
    "internships": ("intern",), "placement": ("placement", "campus", "fresher"),
    "coding": ("coding", "programming", "leetcode", "code", "dsa", "algorithm"),
    "interview": ("interview",), "aptitude": ("aptitude", "quantitative"),
    "reasoning": ("reasoning",), "verbal": ("verbal", "english"),
    "sql": ("sql",), "dbms": ("dbms", "database"), "operating systems": ("operating system",),
    "networks": ("computer network",), "ai": ("artificial intelligence", " ai "),
    "ml": ("machine learning", " ml "), "python": ("python",), "web": ("web development", "javascript"),
}


def resource_links(query: str, kind: str = "any", limit: int = 6) -> list[dict]:
    text = " " + query.lower().strip() + " "
    topics = {topic for topic, terms in TOPICS.items() if any(term in text for term in terms)}
    named = [r for r in RESOURCES if r[0].lower() in text and (kind == "any" or r[3] == kind)]
    candidates = []
    for row in RESOURCES:
        name, url, description, category, tags = row
        if kind != "any" and category != kind:
            continue
        score = sum(1 for topic in topics if topic in tags)
        if row in named:
            score += 10
        if score:
            candidates.append((score, row))
    candidates.sort(key=lambda pair: -pair[0])
    rows = [{"name": r[0], "url": r[1], "description": r[2], "kind": r[3]} for _, r in candidates[:limit]]
    if not rows or (kind == "channel" and len(rows) < limit):
        search = ("https://www.youtube.com/results?" + urlencode({"search_query": query + " channel"}) if kind == "channel"
                  else "https://www.google.com/search?" + urlencode({"q": query}))
        rows.append({"name": "Search YouTube" if kind == "channel" else "Search the web", "url": search,
                     "description": "Search results for your query.", "kind": "search"})
    return rows


def requested_resources(message: str) -> list[dict]:
    text = message.lower()
    channel = bool(re.search(r"youtube|you\s*tube|channels?\b|videos?\b", text))
    links = bool(re.search(r"websites?|links?\b|sites?\b|resources?\b|where (can|do|to)|portals?\b", text))
    if not channel and not links:
        return []
    return resource_links(message, "channel" if channel else "website", 8)
