from typing import TypedDict


class ExecutionResult(TypedDict, total=False):
    verdict: str
    stdout: str
    stderr: str
    runtime_ms: int | None
    memory_kb: int | None
