"""Refresh public LeetCode link metadata. No statements or solutions are imported."""
import json
from pathlib import Path

import httpx

SOURCE = "https://raw.githubusercontent.com/juyingnan/leetcode_problems/main/simplified_problems.json"
OUTPUT = Path(__file__).resolve().parents[3] / "frontend" / "src" / "data" / "leetcodeCatalog.json"


def main():
    response = httpx.get(SOURCE, timeout=45, follow_redirects=True)
    response.raise_for_status()
    items = response.json()["stat_status_pairs"]
    levels = {1: "Easy", 2: "Medium", 3: "Hard"}
    unique = {}
    for item in items:
        number, title, slug, level = (item.get(k) for k in ("id", "title", "slug", "level"))
        if not isinstance(number, int) or not isinstance(title, str) or not isinstance(slug, str) or level not in levels:
            continue
        if not slug or any(c not in "abcdefghijklmnopqrstuvwxyz0123456789-" for c in slug):
            continue
        unique[slug] = {"number": number, "slug": "lc-" + slug, "title": title,
                        "topic": "LeetCode", "difficulty": levels[level], "tags": ["LeetCode"],
                        "platform": "LeetCode", "source_url": "https://leetcode.com/problems/" + slug + "/"}
    rows = sorted(unique.values(), key=lambda row: row["number"])[:1000]
    if len(rows) < 1000:
        raise ValueError("The source returned fewer than 1,000 valid entries; existing catalog was preserved.")
    OUTPUT.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Saved", len(rows), "catalog links to", OUTPUT)


if __name__ == "__main__":
    main()
