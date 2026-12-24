from typing import Protocol

from app.services.code_execution.schemas import ExecutionResult


class CodeExecutor(Protocol):
    async def run_cases(self, source_code: str, language: str, tests: list[dict],
                        time_limit: int, memory_limit: int) -> list[ExecutionResult]: ...
