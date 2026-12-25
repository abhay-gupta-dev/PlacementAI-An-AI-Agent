"""Fetch public feeds once per refresh window and filter locally."""
import asyncio
import re
import time
from collections import defaultdict, deque

import httpx

from app.core.config import settings
from app.services.jobs import arbeitnow, jobicy, remotive
from app.services.jobs.company_boards import fetch_boards

PROVIDERS = {
    "Remotive": remotive.normalize,
    "Jobicy": jobicy.normalize,
    "Arbeitnow": arbeitnow.normalize,
    "Greenhouse": None,
    "Lever": None,
}
ATTRIBUTION = {
    "Remotive": "https://remotive.com/",
    "Jobicy": "https://jobicy.com/",
    "Arbeitnow": "https://www.arbeitnow.com/",
    "Greenhouse": "https://www.greenhouse.com/",
    "Lever": "https://www.lever.co/",
}
_cache: dict[str, tuple[float, list[dict], str | None]] = {}
_locks: dict[str, asyncio.Lock] = {}
_search_cache: dict[tuple, tuple[float, dict]] = {}


def provider_config(name):
    return {
        "Remotive": (settings.remotive_enabled, settings.remotive_base_url, 21600),
        "Jobicy": (settings.jobicy_enabled, settings.jobicy_base_url, 3600),
        "Arbeitnow": (settings.arbeitnow_enabled, settings.arbeitnow_base_url, 0),
        "Greenhouse": (settings.greenhouse_enabled, "", 1800),
        "Lever": (settings.lever_enabled, "", 1800),
    }[name]


async def fetch_feed(name: str) -> tuple[list[dict], str | None]:
    enabled, url, minimum_interval = provider_config(name)
    if not enabled:
        return [], None
    ttl = max(60, settings.job_cache_ttl, minimum_interval)
    lock = _locks.setdefault(name, asyncio.Lock())
    async with lock:
        cached = _cache.get(name)
        if cached and time.monotonic() - cached[0] < (max(300, minimum_interval) if cached[2] else ttl):
            return cached[1], cached[2]
        if name in ("Greenhouse", "Lever"):
            rows, failures, total = await fetch_boards(name)
            note = f"{name}: {failures} of {total} company boards could not be reached." if failures else None
            if failures == total and cached and cached[1]:
                rows = cached[1]
                note += " Showing previously retrieved listings."
            _cache[name] = (time.monotonic(), rows, note)
            return rows, note
        rows = []
        try:
            async with httpx.AsyncClient(timeout=settings.job_request_timeout, follow_redirects=True) as client:
                cursor = None
                for page in range(1, 4):
                    params = {}
                    if name == "Jobicy":
                        params["count"] = 100
                        if cursor:
                            params["cursor"] = cursor
                    elif name == "Arbeitnow":
                        params["page"] = page
                    response = await client.get(url, params=params)
                    response.raise_for_status()
                    payload = response.json()
                    items = payload.get("data" if name == "Arbeitnow" else "jobs")
                    if not isinstance(items, list):
                        raise ValueError("Unexpected feed format")
                    rows.extend(record for item in items if isinstance(item, dict)
                                if (record := PROVIDERS[name](item)) is not None)
                    if name == "Remotive":
                        break
                    if name == "Jobicy":
                        cursor = payload.get("nextCursor")
                        if not cursor:
                            break
                    elif not (payload.get("links") or {}).get("next"):
                        break
            _cache[name] = (time.monotonic(), rows, None)
            return rows, None
        except (httpx.HTTPError, ValueError, TypeError, AttributeError):
            note = f"{name} is unavailable. " + ("Showing cached listings." if cached and cached[1] else "Other sources may still be available.")
            fallback = cached[1] if cached and cached[1] else rows
            _cache[name] = (time.monotonic(), fallback, note)
            return fallback, note


def normalized(value: str) -> str:
    return " ".join(re.findall(r"\w+", (value or "").casefold()))


def deduplicate(rows: list[dict]) -> list[dict]:
    seen_urls, seen_pairs, unique = set(), set(), []
    for row in rows:
        url = row["job_url"].rstrip("/").casefold()
        pair = (normalized(row["title"]), normalized(row["company"]))
        if url in seen_urls or (pair[1] != "not specified" and pair in seen_pairs):
            continue
        seen_urls.add(url)
        seen_pairs.add(pair)
        unique.append(row)
    return unique


def diversify(rows: list[dict]) -> list[dict]:
    """Interleave sources and employers while preserving each group's original order."""
    groups = defaultdict(lambda: defaultdict(deque))
    for row in rows:
        groups[row["provider"]][row["company"]].append(row)
    sources = deque(deque(companies.values()) for companies in groups.values())
    result = []
    while sources:
        companies = sources.popleft()
        company = companies.popleft()
        result.append(company.popleft())
        if company:
            companies.append(company)
        if companies:
            sources.append(companies)
    return result


def filter_jobs(rows, keyword="", location="", remote=False, internship=False, experience=""):
    terms = re.findall(r"[\w+#]+", keyword.casefold())
    results = []
    for row in rows:
        title = row["title"].casefold()
        text = " ".join(str(row.get(key) or "") for key in
                        ("title", "description", "employment_type", "experience_level")).casefold()
        if terms and not all(term in text for term in terms):
            continue
        if location and location.casefold().strip() not in row["location"].casefold():
            continue
        if remote and row["remote_status"] is not True:
            continue
        if internship and not re.search(r"\bintern(ship)?\b|\btrainee\b", title + " " + str(row.get("employment_type") or "").casefold()):
            continue
        if experience:
            aliases = {"entry": ("entry", "junior", "intern", "graduate", "fresher"),
                       "mid": ("mid", "intermediate"), "senior": ("senior", "staff", "principal", "lead")}
            if not any(term in title + " " + str(row.get("experience_level") or "").casefold()
                       for term in aliases.get(experience.casefold(), (experience.casefold(),))):
                continue
        results.append(row)
    return results


def filter_listing_options(rows, job_type="", work_mode=""):
    """Use explicitly reported listing fields for employment and workplace filters."""
    output = []
    for row in rows:
        employment = " ".join(str(row.get(k) or "") for k in ("title", "employment_type")).casefold()
        workplace = " ".join(str(row.get(k) or "") for k in ("location", "workplace_type")).casefold()
        patterns = {"internship": r"\bintern(ship)?\b|\btrainee\b", "full_time": r"\bfull[ -]?time\b",
                    "part_time": r"\bpart[ -]?time\b", "contract": r"\bcontract(or)?\b|\bfreelance\b"}
        if job_type and not re.search(patterns[job_type], employment):
            continue
        if work_mode == "remote" and row.get("remote_status") is not True and not re.search(r"\bremote\b", workplace):
            continue
        if work_mode == "hybrid" and not re.search(r"\bhybrid\b", workplace):
            continue
        if work_mode == "onsite" and not re.search(r"\bon[ -]?site\b|\bin[ -]?office\b", workplace):
            continue
        output.append(row)
    return output


async def search_jobs(keyword="", location="", remote=False, internship=False, experience="", page=1, page_size=20, job_type="", work_mode=""):
    key = (keyword, location, remote, internship, experience, page, page_size, job_type, work_mode)
    cached = _search_cache.get(key)
    if cached and time.monotonic() - cached[0] < max(60, settings.job_cache_ttl):
        return cached[1]
    names = [name for name in PROVIDERS if provider_config(name)[0]]
    feeds = await asyncio.gather(*(fetch_feed(name) for name in names))
    rows = deduplicate([row for feed, _ in feeds for row in feed])
    rows = filter_jobs(rows, keyword, location, remote, internship, experience)
    rows = filter_listing_options(rows, job_type, work_mode)
    rows.sort(key=lambda row: (normalized(row["title"]) == normalized(keyword), row["published_date"] or ""), reverse=True)
    rows = diversify(rows)
    total = len(rows)
    offset = (page - 1) * page_size
    result = {"results": rows[offset:offset + page_size], "total": total, "page": page,
            "page_size": page_size, "has_more": offset + page_size < total,
            "sources": names, "attribution": {name: ATTRIBUTION[name] for name in names},
            "notes": [note for _, note in feeds if note]}
    if not result["notes"]:
        if len(_search_cache) >= 128:
            _search_cache.pop(next(iter(_search_cache)))
        _search_cache[key] = (time.monotonic(), result)
    return result
