"""Read published roles from public Greenhouse and Lever career boards."""
import asyncio
from datetime import datetime, timezone

import httpx

from app.services.jobs.base import job_record

GREENHOUSE = {
    "stripe": "Stripe", "airbnb": "Airbnb", "databricks": "Databricks", "figma": "Figma",
    "cloudflare": "Cloudflare", "notion": "Notion", "mongodb": "MongoDB", "reddit": "Reddit",
    "discord": "Discord", "ramp": "Ramp", "plaid": "Plaid", "doordash": "DoorDash",
    "coinbase": "Coinbase", "asana": "Asana", "brex": "Brex", "anthropic": "Anthropic",
    "openai": "OpenAI",
}
LEVER = {
    "lever": "Lever", "wealthsimple": "Wealthsimple", "palantir": "Palantir", "gusto": "Gusto",
    "snyk": "Snyk", "samsara": "Samsara",
}


def greenhouse_record(company, item):
    location = (item.get("location") or {}).get("name", "")
    return job_record(id=item.get("id"), title=item.get("title"), company=company, location=location,
                      description=item.get("content"), url=item.get("absolute_url"), employment=None,
                      date=None, provider="Greenhouse", remote=True if "remote" in location.casefold() else None)


def lever_record(company, item):
    categories = item.get("categories") or {}
    created = item.get("createdAt")
    date = datetime.fromtimestamp(created / 1000, timezone.utc).isoformat() if isinstance(created, (int, float)) and 0 < created < 10**15 else None
    workplace = item.get("workplaceType")
    return job_record(id=item.get("id"), title=item.get("text"), company=company,
                      location=categories.get("location"), description=item.get("descriptionPlain") or item.get("description"),
                      url=item.get("applyUrl") or item.get("hostedUrl"), employment=categories.get("commitment"),
                      date=date, provider="Lever", remote=True if workplace == "remote" else False if workplace else None,
                      level=categories.get("level"))


async def fetch_boards(provider):
    boards = GREENHOUSE if provider == "Greenhouse" else LEVER
    semaphore = asyncio.Semaphore(5)
    async with httpx.AsyncClient(timeout=25, follow_redirects=True) as client:
        async def fetch_board(token, company):
            async with semaphore:
                try:
                    if provider == "Greenhouse":
                        response = await client.get("https://boards-api.greenhouse.io/v1/boards/" + token + "/jobs",
                                                    params={"content": "true"})
                        response.raise_for_status()
                        items = response.json().get("jobs", [])
                        normalize = greenhouse_record
                    else:
                        response = await client.get("https://api.lever.co/v0/postings/" + token, params={"mode": "json"})
                        response.raise_for_status()
                        items = response.json()
                        normalize = lever_record
                    if not isinstance(items, list):
                        return None
                    return [row for item in items if isinstance(item, dict) and (row := normalize(company, item))]
                except (httpx.HTTPError, ValueError, TypeError, AttributeError, OverflowError):
                    return None
        batches = await asyncio.gather(*(fetch_board(token, company) for token, company in boards.items()))
    return [row for batch in batches if batch is not None for row in batch], sum(batch is None for batch in batches), len(boards)
