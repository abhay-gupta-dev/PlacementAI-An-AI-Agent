"""Import Codeforces problem metadata and source links, without problem statements."""
import asyncio
import json
from pathlib import Path

from app.services.catalog.providers import CodeforcesProvider

OUTPUT = Path(__file__).resolve().parents[3] / "frontend" / "src" / "data" / "codeforcesCatalog.json"


async def main():
    problems = await CodeforcesProvider().fetch()
    rated = [p for p in problems if p.rating and p.difficulty]
    rated.sort(key=lambda p: int(p.external_id.rstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZ")) if p.external_id.rstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZ").isdigit() else 0, reverse=True)
    rows = []
    for p in rated[:1000]:
        rows.append({"number": p.external_id, "slug": "cf-" + p.external_id.lower(), "title": p.title,
                     "topic": p.topic_tags[0] if p.topic_tags else "Algorithms", "difficulty": p.difficulty,
                     "tags": p.topic_tags, "platform": "Codeforces", "source_url": p.source_url})
    if len(rows) < 1000:
        raise ValueError("The provider returned fewer than 1,000 rated problems.")
    OUTPUT.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Saved", len(rows), "Codeforces links")


if __name__ == "__main__":
    asyncio.run(main())
