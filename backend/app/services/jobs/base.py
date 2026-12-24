"""Shared job fields and helpers for public feeds."""
import html
import re
from datetime import datetime, timezone
from urllib.parse import urlparse


def plain(value) -> str:
    if isinstance(value, list):
        value = ", ".join(str(part) for part in value)
    return " ".join(html.unescape(re.sub(r"<[^>]*>", " ", str(value or ""))).split())


def date_string(value) -> str | None:
    if isinstance(value, (int, float)):
        try:
            return datetime.fromtimestamp(value, timezone.utc).isoformat()
        except (ValueError, OverflowError, OSError):
            return None
    return str(value) if value else None


def job_record(*, id, title, company, location, description, url, employment, date,
               provider, remote, level=None) -> dict | None:
    if not title or not url or urlparse(str(url)).scheme not in ("http", "https"):
        return None
    return {
        "job_id": str(id or url), "title": plain(title),
        "company": plain(company) or "Not specified",
        "location": plain(location) or ("Remote · eligibility unspecified" if remote else "Not specified"),
        "description": plain(description), "job_url": str(url),
        "employment_type": plain(employment) or None, "published_date": date_string(date),
        "provider": provider, "remote_status": remote, "experience_level": plain(level) or None,
        # Compatibility with the existing job cards and saved-job endpoint.
        "id": str(id or url), "url": str(url), "source": provider, "posted_at": date_string(date),
    }
