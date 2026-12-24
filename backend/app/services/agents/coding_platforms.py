"""Curated links to official coding practice pages."""
from app.services.agents.tool_schemas import Platforms

PLATFORMS = [
    ("LeetCode", "https://leetcode.com/problemset/", "Interview-style DSA and SQL practice.", ("interviews", "algorithms")),
    ("GeeksforGeeks", "https://www.geeksforgeeks.org/explore", "Topic-based DSA problems and learning resources.", ("interviews", "algorithms")),
    ("HackerRank", "https://www.hackerrank.com/domains/algorithms", "Algorithm exercises and coding assessments.", ("interviews", "algorithms")),
    ("Codeforces", "https://codeforces.com/problemset", "Rated competitive programming problems.", ("competitive", "algorithms")),
    ("CodeChef", "https://www.codechef.com/practice", "Competitive programming practice and contests.", ("competitive", "algorithms")),
    ("AtCoder", "https://atcoder.jp/contests/", "Programming contests and past contest problems.", ("competitive", "algorithms")),
    ("CSES", "https://cses.fi/problemset/", "Structured algorithm problem sets.", ("competitive", "algorithms")),
    ("HackerEarth", "https://www.hackerearth.com/practice/", "Practice programming and data structures.", ("interviews", "competitive", "algorithms")),
    ("Exercism", "https://exercism.org/tracks", "Language-specific exercises and practice tracks.", ("languages",)),
    ("Codewars", "https://www.codewars.com/kata/search", "Community programming exercises called kata.", ("languages", "algorithms")),
    ("SPOJ", "https://www.spoj.com/problems/", "Online judge with a large problem collection.", ("competitive", "algorithms")),
    ("Project Euler", "https://projecteuler.net/archives", "Mathematical programming puzzles.", ("algorithms", "competitive")),
]


async def coding_platforms(args: Platforms, context: dict) -> dict:
    rows = PLATFORMS
    if args.name.strip():
        term = args.name.strip().casefold().replace(" ", "")
        rows = [row for row in rows if term in row[0].casefold().replace(" ", "")]
    if args.purpose != "general":
        rows = [row for row in rows if args.purpose in row[3]]
    return {"platforms": [{"name": name, "url": url, "description": description}
                          for name, url, description, _ in rows[:args.limit]],
            "source": "Curated official practice links"}
