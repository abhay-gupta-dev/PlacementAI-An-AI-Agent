import asyncio
from dataclasses import dataclass
from typing import Protocol

import httpx


@dataclass(frozen=True)
class ProblemMetadata:
    provider: str
    external_id: str
    title: str
    difficulty: str | None
    rating: int | None
    topic_tags: list[str]
    source_url: str
    content_license: str


class CatalogProvider(Protocol):
    name: str

    async def fetch(self) -> list[ProblemMetadata]: ...


class ProviderError(RuntimeError):
    pass


def normalize_codeforces(item: dict) -> ProblemMetadata | None:
    contest = item.get("contestId")
    index = item.get("index")
    title = item.get("name")
    if not isinstance(contest, int) or contest <= 0 or not isinstance(index, str) or not index.isalnum():
        return None
    if not isinstance(title, str) or not title.strip():
        return None
    rating = item.get("rating")
    rating = rating if isinstance(rating, int) and rating > 0 else None
    difficulty = None if rating is None else ("Easy" if rating <= 1200 else "Medium" if rating <= 1900 else "Hard")
    tags = item.get("tags", [])
    tags = sorted({tag.strip()[:80] for tag in tags if isinstance(tag, str) and tag.strip()}) if isinstance(tags, list) else []
    return ProblemMetadata(
        provider="codeforces", external_id=f"{contest}{index}"[:100], title=title.strip()[:300],
        difficulty=difficulty, rating=rating, topic_tags=tags,
        source_url=f"https://codeforces.com/problemset/problem/{contest}/{index}",
        content_license="metadata_only",
    )


class CodeforcesProvider:
    name = "codeforces"

    def __init__(self, transport: httpx.AsyncBaseTransport | None = None):
        self.transport = transport

    async def fetch(self) -> list[ProblemMetadata]:
        async with httpx.AsyncClient(timeout=45, transport=self.transport) as client:
            for attempt in range(3):
                try:
                    response = await client.get(
                        "https://codeforces.com/api/problemset.problems", params={"lang": "en"}
                    )
                    if response.status_code == 429 or response.status_code >= 500:
                        raise httpx.HTTPStatusError("Temporary provider error", request=response.request, response=response)
                    response.raise_for_status()
                    payload = response.json()
                    if not isinstance(payload, dict):
                        raise ProviderError("Invalid Codeforces response.")
                    if payload.get("status") != "OK":
                        if "limit" in str(payload.get("comment", "")).lower():
                            if attempt < 2:
                                await asyncio.sleep(2.5 * (attempt + 1))
                                continue
                        raise ProviderError("Codeforces did not return a successful response.")
                    problems = (payload.get("result") or {}).get("problems")
                    if not isinstance(problems, list):
                        raise ProviderError("Codeforces response has no problem list.")
                    unique = {}
                    for item in problems:
                        normalized = normalize_codeforces(item) if isinstance(item, dict) else None
                        if normalized:
                            unique[normalized.external_id] = normalized
                    return list(unique.values())
                except (httpx.TimeoutException, httpx.NetworkError, httpx.HTTPStatusError) as exc:
                    retryable = not isinstance(exc, httpx.HTTPStatusError) or exc.response.status_code == 429 or exc.response.status_code >= 500
                    if not retryable or attempt == 2:
                        raise ProviderError("Codeforces request failed.") from exc
                    await asyncio.sleep(2.5 * (attempt + 1))
                except (ValueError, AttributeError) as exc:
                    raise ProviderError("Codeforces returned invalid data.") from exc
        raise ProviderError("Codeforces request failed.")
