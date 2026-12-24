"""Ordered interview curricula. Each new session starts with an introduction."""

INTRO = ("Introduction", "Please introduce yourself, describe your background, and tell me what role you are preparing for.")
BEHAVIORAL = [
    ("Motivation", "Why are you interested in this role, and what would you bring to the team?"),
    ("Projects", "Describe a project you are proud of. What was your contribution and its outcome?"),
    ("Teamwork", "Tell me about a time you worked through a disagreement with a teammate."),
    ("Problem solving", "Describe a difficult problem you faced and how you approached it."),
    ("Learning", "Tell me about a mistake and what you learned from it."),
    ("Communication", "How would you explain a technical decision to a nontechnical stakeholder?"),
    ("Reflection", "What skill are you currently improving, and how are you measuring progress?"),
]
TECHNICAL = [
    ("Complexity", "What do time and space complexity describe? Give an example."),
    ("Arrays and strings", "How would you find repeated values in an array? Discuss your approach."),
    ("Stacks and queues", "Compare a stack and a queue. When would you use each?"),
    ("Trees and graphs", "How do breadth-first and depth-first traversal differ?"),
    ("Algorithms", "Explain binary search and the condition that makes it applicable."),
    ("OOP", "Explain encapsulation and composition with a practical example."),
    ("Databases", "What is a database index, and what trade-offs does it introduce?"),
    ("SQL", "How does a LEFT JOIN differ from an INNER JOIN?"),
    ("Operating systems", "What is the difference between a process and a thread?"),
    ("Networking", "What happens at a high level when a browser requests a web page?"),
    ("Projects", "Walk me through a project architecture and one technical decision you made."),
]


def _legacy_interview_plan(kind: str, role: str) -> list[tuple[str, str]]:
    introduction = ("Introduction", f"Please introduce yourself, summarize your background, and tell me why you are interested in the {role} role.")
    if kind == "behavioral":
        return [introduction, *BEHAVIORAL]
    if kind == "technical":
        return [introduction, *TECHNICAL]
    return [introduction, *BEHAVIORAL[:3], *TECHNICAL, *BEHAVIORAL[3:]]

# Version 2 adds a broader placement syllabus. Version 1 sessions retain their order.
PLACEMENT_TOPICS = [
    ("Education", "Which subjects or courses best prepared you for this role?"),
    ("Resume", "Walk me through the most relevant experience on your resume."),
    ("Communication", "Explain a complex idea to someone with no technical background."),
    ("Quantitative aptitude", "A team completes three fifths of a task in six days. At the same rate, how long will the whole task take? Explain your reasoning."),
    ("Logical reasoning", "A, C, F, J, O are consecutive terms in a pattern. What comes next and why?"),
    ("Verbal ability", "How would you revise an ambiguous sentence in a professional email? Give an example."),
]
ADVANCED_TECHNICAL = [
    ("Programming fundamentals", "Explain variables, functions, and error handling using a small example."),
    ("Linked lists", "How would you detect a cycle in a linked list?"),
    ("Hash maps", "How do hash maps handle collisions and what affects lookup time?"),
    ("Recursion", "What makes a recursive solution terminate? Discuss its space cost."),
    ("Sorting", "Compare merge sort and quicksort."),
    ("Dynamic programming", "How do you identify overlapping subproblems and define a DP state?"),
    ("Greedy algorithms", "How would you decide whether a greedy approach is correct?"),
    ("Heaps", "How would you keep track of the largest k values in a stream?"),
    ("Tries", "When might a trie be useful for searching words?"),
    ("Bit manipulation", "How can you check whether an integer is a power of two?"),
    ("Sliding window", "How would you find the longest substring without repeated characters?"),
    ("System design", "Design a URL shortening service. What components would you consider?"),
    ("APIs", "How would you design a paginated API for a list of jobs?"),
    ("Concurrency", "What is a race condition in a shared counter, and how can you prevent it?"),
    ("Testing", "How would you test a function that calculates a placement eligibility score?"),
    ("Development workflow", "Describe how you would collaborate on a feature using version control."),
    ("Web fundamentals", "Describe the roles of HTML, CSS, and JavaScript in a web application."),
    ("Project discussion", "What challenge did you encounter in a project, and how did you validate your solution?"),
]


def interview_plan(kind: str, role: str, version: int = 2) -> list[tuple[str, str]]:
    original = _legacy_interview_plan(kind, role)
    if version == 1:
        return original
    if kind == "behavioral":
        return [*original[:1], PLACEMENT_TOPICS[0], PLACEMENT_TOPICS[1], *original[1:], PLACEMENT_TOPICS[2]]
    if kind == "technical":
        return [*original[:1], PLACEMENT_TOPICS[1], *ADVANCED_TECHNICAL[:1], *original[1:], *ADVANCED_TECHNICAL[1:]]
    return [*original[:1], *PLACEMENT_TOPICS, *original[1:], *ADVANCED_TECHNICAL]

