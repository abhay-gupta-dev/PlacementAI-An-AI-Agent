"""Bibliographic search for reading recommendations, using public metadata."""
import re
from urllib.parse import quote, urlencode

import httpx


def reading_request(message: str) -> tuple[str, str, int] | None:
    text = message.strip()
    if not re.search(r"\b(recommend|suggest|find|list|show|give|read|reading|looking for|best|top|links?)\b", text, re.I):
        return None
    if re.search(r"\b(research papers?|academic papers?|scholarly articles?|research articles?)\b", text, re.I):
        kind = "papers"
    elif re.search(r"\b(novels?|fiction)\b", text, re.I):
        kind = "novels"
    elif re.search(r"\b(books?|textbooks?)\b", text, re.I):
        kind = "books"
    else:
        return None
    topic = re.search(r"\b(?:about|on|for|regarding|related to|to learn)\s+(.+)", text, re.I)
    if topic:
        query = topic.group(1).strip(" .?!")
    else:
        title = re.search(r"\b(?:read|find)\s+(.+)", text, re.I)
        query = title.group(1).strip(" .?!") if title else ""
        query = re.sub(r"^(?:\d+|a|some|the|best|top)\s+", "", query, flags=re.I)
        query = re.sub(r"\b(?:research papers?|academic papers?|scholarly articles?|research articles?|novels?|fiction|textbooks?|books?)\b", "", query, flags=re.I).strip()
        if query.lower() in {"a", "an", "some", "the", "best", "top"}:
            query = ""
    if not query:
        query = "fiction novels" if kind == "novels" else "computer science" if kind == "papers" else "computer science textbooks"
    count = re.search(r"\b(\d{1,2})\b", text)
    limit = max(1, min(12, int(count.group(1)))) if count else 6
    return kind, query[:250], limit


def search_link(kind: str, query: str) -> dict:
    if kind == "papers":
        url = "https://search.crossref.org/?" + urlencode({"q": query})
        name = "Search Crossref"
    else:
        url = "https://openlibrary.org/search?" + urlencode({"q": query})
        name = "Search Open Library"
    return {"name": name, "url": url, "description": "Search results for " + query, "kind": "search"}


async def reading_resources(kind: str, query: str, limit: int) -> list[dict]:
    rows = []
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=False) as client:
            if kind == "papers":
                response = await client.get("https://api.crossref.org/works", params={
                    "query.bibliographic": query,
                    "rows": min(30, limit * 3), "select": "DOI,title,author,published,type"})
                response.raise_for_status()
                for item in response.json()["message"]["items"]:
                    if item.get("type") not in {"journal-article", "proceedings-article", "posted-content"}:
                        continue
                    title = next(iter(item.get("title") or []), "")
                    doi = item.get("DOI", "")
                    if not title or not re.fullmatch(r"10\.\d{4,9}/\S+", doi):
                        continue
                    authors = [a.get("family", "") for a in (item.get("author") or [])[:3]]
                    rows.append({"name": title, "url": "https://doi.org/" + quote(doi, safe="/"),
                                 "description": "Research record" + (" · " + ", ".join(filter(None, authors)) if any(authors) else ""),
                                 "kind": "paper"})
                    if len(rows) >= limit:
                        break
            else:
                response = await client.get("https://openlibrary.org/search.json", params={
                    "q": query, "limit": limit, "fields": "key,title,author_name,first_publish_year"})
                response.raise_for_status()
                for item in response.json()["docs"]:
                    key, title = item.get("key", ""), item.get("title", "")
                    if not title or not re.fullmatch(r"/works/OL\d+W", key):
                        continue
                    authors = ", ".join((item.get("author_name") or [])[:3])
                    year = item.get("first_publish_year")
                    rows.append({"name": title, "url": "https://openlibrary.org" + key,
                                 "description": " · ".join(str(v) for v in (authors, year) if v) or "Book record",
                                 "kind": "book"})
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        pass
    return rows or [search_link(kind, query)]


def topic_search_link(message: str) -> dict:
    """A labelled search link, never a claimed source citation."""
    query = " ".join(message.split())[:200]
    return {"name": "Search for further reading", "url": "https://www.google.com/search?" + urlencode({"q": query}),
            "description": "Web search results for this question.", "kind": "search"}
