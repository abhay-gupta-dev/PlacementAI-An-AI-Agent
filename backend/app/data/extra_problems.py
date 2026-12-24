"""Additional original PlacementAI exercises with input/output test cases."""


def problem(slug, title, topic, difficulty, statement, input_format, output_format, constraints, tags, cases):
    return {
        "slug": slug, "title": title, "topic": topic, "difficulty": difficulty,
        "statement": statement, "input_format": input_format, "output_format": output_format,
        "constraints": constraints, "tags": tags, "time_limit": 2, "memory_limit": 128000,
        "examples": [{"input": cases[0][0], "output": cases[0][1]}],
        "tests": [{"stdin": inp, "expected": out, "hidden": i > 0} for i, (inp, out) in enumerate(cases)],
    }


EXTRA_PROBLEMS = [
    problem("range-totals", "Range Totals", "Prefix Sums", "Easy",
            "Answer inclusive range-sum queries on a fixed integer array. Indices start at zero.",
            "n q, then n integers, then q pairs l r.",
            "Print one sum per line.", "1 ≤ n, q ≤ 200000; |a[i]| ≤ 10^9.",
            ["prefix sums", "arrays"], [
                ("5 3\n2 4 1 3 5\n0 2\n2 4\n3 3\n", "7\n9\n3"),
                ("1 1\n-7\n0 0\n", "-7"),
                ("3 2\n-2 5 -1\n0 2\n1 2\n", "2\n4"),
            ]),
    problem("rising-streak", "Rising Streak", "Arrays", "Easy",
            "Find the length of the longest contiguous strictly increasing run.",
            "n followed by n integers.", "The maximum run length.", "1 ≤ n ≤ 200000.",
            ["arrays", "linear scan"], [
                ("7\n1 3 4 2 5 6 7\n", "4"),
                ("4\n5 5 5 5\n", "1"),
                ("3\n-3 -2 -1\n", "3"),
            ]),
    problem("run-compression", "Run Compression", "Strings", "Easy",
            "Compress each maximal run of identical characters as the character followed by its run length, including runs of length one.",
            "One nonempty lowercase string.", "The compressed string.", "1 ≤ length ≤ 200000.",
            ["strings", "counting"], [
                ("aaabbc\n", "a3b2c1"), ("z\n", "z1"), ("abab\n", "a1b1a1b1"),
            ]),
    problem("matrix-transpose", "Matrix Transpose", "Matrices", "Easy",
            "Transpose a rectangular integer matrix.",
            "r c followed by r rows of c integers.", "Print c rows of r space-separated integers.",
            "1 ≤ r, c ≤ 500.", ["matrix", "arrays"], [
                ("2 3\n1 2 3\n4 5 6\n", "1 4\n2 5\n3 6"),
                ("1 2\n-1 9\n", "-1\n9"), ("2 1\n7\n8\n", "7 8"),
            ]),
    problem("binary-ones", "Count Binary Ones", "Bit Operations", "Easy",
            "Count the set bits in the nonnegative integer n.",
            "One integer n.", "The number of 1 bits.", "0 ≤ n ≤ 10^18.",
            ["bit operations"], [
                ("13\n", "3"), ("0\n", "0"), ("255\n", "8"),
            ]),
    problem("digit-mirror-sum", "Digit Sum on a Range", "Number Theory", "Easy",
            "Sum the decimal digits of every integer from 1 through n inclusive.",
            "One integer n.", "The total digit sum.", "1 ≤ n ≤ 1000000.",
            ["number theory", "iteration"], [
                ("12\n", "51"), ("1\n", "1"), ("10\n", "46"),
            ]),
    problem("sorted-intersection", "Sorted Intersection", "Arrays", "Easy",
            "Print the distinct values present in both arrays, in ascending order.",
            "n m, then n integers, then m integers.",
            "Space-separated values, or EMPTY if there are none.",
            "1 ≤ n, m ≤ 200000.", ["arrays", "sets", "two pointers"], [
                ("4 4\n1 2 2 5\n2 3 5 5\n", "2 5"),
                ("2 1\n1 3\n4\n", "EMPTY"), ("1 1\n-2\n-2\n", "-2"),
            ]),
    problem("clock-offset", "Clock Offset", "Number Theory", "Easy",
            "A clock shows a 24-hour time. Add d minutes, wrapping around midnight, and print the resulting time.",
            "Three integers h m d, where h is hours and m is minutes.",
            "Time as HH:MM with two digits per field.", "0 ≤ h < 24; 0 ≤ m < 60; |d| ≤ 10^9.",
            ["modular arithmetic", "implementation"], [
                ("23 50 25\n", "00:15"), ("0 10 -20\n", "23:50"), ("9 5 60\n", "10:05"),
            ]),
    problem("interval-union", "Interval Union", "Intervals", "Medium",
            "Merge overlapping closed intervals. Intervals sharing an endpoint also merge. Print the merged intervals in ascending order.",
            "n followed by n lines containing l r.",
            "Print the number of merged intervals, then one interval per line.",
            "1 ≤ n ≤ 200000; -10^9 ≤ l ≤ r ≤ 10^9.",
            ["sorting", "intervals"], [
                ("3\n1 4\n3 7\n10 12\n", "2\n1 7\n10 12"),
                ("2\n0 2\n2 5\n", "1\n0 5"), ("1\n-3 -1\n", "1\n-3 -1"),
            ]),
    problem("shortest-network-path", "Shortest Network Path", "Graphs", "Medium",
            "Find the shortest path length in edges between s and t in an undirected unweighted graph. Return -1 if unreachable.",
            "n m s t, followed by m edges u v. Vertices are numbered 0 to n-1.",
            "The shortest distance or -1.", "1 ≤ n ≤ 200000; 0 ≤ m ≤ 200000.",
            ["graphs", "breadth first search"], [
                ("4 3 0 3\n0 1\n1 2\n2 3\n", "3"),
                ("3 1 0 2\n0 1\n", "-1"), ("1 0 0 0\n", "0"),
            ]),
    problem("inversion-total", "Inversion Total", "Sorting", "Medium",
            "Count pairs i < j for which a[i] > a[j]. Equal values do not count.",
            "n followed by n integers.", "The inversion count.",
            "1 ≤ n ≤ 200000; |a[i]| ≤ 10^9.", ["merge sort", "counting"], [
                ("5\n2 4 1 3 5\n", "3"), ("3\n3 2 1\n", "3"), ("3\n2 2 2\n", "0"),
            ]),
    problem("sequence-climb", "Increasing Subsequence Length", "Dynamic Programming", "Medium",
            "Find the length of the longest strictly increasing subsequence. Elements need not be adjacent.",
            "n followed by n integers.", "The subsequence length.",
            "1 ≤ n ≤ 100000; |a[i]| ≤ 10^9.", ["dynamic programming", "binary search"], [
                ("6\n3 1 4 2 5 6\n", "4"), ("4\n4 3 2 1\n", "1"), ("4\n1 1 2 2\n", "2"),
            ]),
    problem("edit-steps", "Minimum Edit Steps", "Dynamic Programming", "Medium",
            "Find the minimum number of single-character insertions, deletions or substitutions needed to transform the first string into the second.",
            "Two lines containing strings of lowercase letters; either may be empty.",
            "The minimum number of edits.", "Each string has length at most 1000.",
            ["dynamic programming", "strings"], [
                ("kitten\nsitting\n", "3"), ("abc\nabc\n", "0"), ("\nabc\n", "3"),
            ]),
    problem("minimum-jumps", "Minimum Forward Jumps", "Dynamic Programming", "Medium",
            "At position i you may jump forward by any distance from 1 to a[i]. Find the minimum jumps from the first position to the last, or -1 if unreachable.",
            "n followed by n nonnegative integers.", "The minimum jumps or -1.",
            "1 ≤ n ≤ 200000; 0 ≤ a[i] ≤ 10^9.", ["greedy", "arrays"], [
                ("5\n2 3 1 1 4\n", "2"), ("4\n1 0 2 1\n", "-1"), ("1\n0\n", "0"),
            ]),
    problem("subarray-divisibility", "Divisible Segment Count", "Prefix Sums", "Medium",
            "Count nonempty contiguous segments whose sum is divisible by k.",
            "n k followed by n integers.", "The number of qualifying segments.",
            "1 ≤ n, k ≤ 200000; |a[i]| ≤ 10^9.", ["prefix sums", "hash map"], [
                ("5 3\n1 2 3 4 1\n", "4"), ("3 2\n-1 1 2\n", "3"), ("1 5\n1\n", "0"),
            ]),
    problem("grid-path-count", "Open Grid Paths", "Dynamic Programming", "Medium",
            "Count paths from the top-left to the bottom-right of a grid, moving only right or down. Cells marked # are blocked and . are open. Return the count modulo 1000000007.",
            "r c followed by r strings of length c.", "The number of paths modulo 1000000007.",
            "1 ≤ r, c ≤ 1000.", ["dynamic programming", "matrix"], [
                ("2 3\n...\n...\n", "3"), ("2 2\n.#\n..\n", "1"), ("1 1\n#\n", "0"),
            ]),
    problem("task-order", "Dependency Order", "Graphs", "Hard",
            "Given directed dependencies u before v, print the lexicographically smallest topological order. If a cycle exists print -1.",
            "n m followed by m directed edges u v. Vertices are numbered 0 to n-1.",
            "Space-separated vertices or -1.", "1 ≤ n ≤ 200000; 0 ≤ m ≤ 200000.",
            ["graphs", "topological sort", "heap"], [
                ("4 3\n0 2\n1 2\n2 3\n", "0 1 2 3"),
                ("2 2\n0 1\n1 0\n", "-1"), ("3 0\n", "0 1 2"),
            ]),
]
