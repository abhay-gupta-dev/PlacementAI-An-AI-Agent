from functools import lru_cache

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "PlacementAI"
    api_v1_prefix: str = "/api/v1"
    debug: bool = False
    secret_key: str = "replace-this-before-deploying"
    access_token_expire_minutes: int = 60
    database_url: str = "postgresql+psycopg://placementai:change-me@localhost:5432/placementai"
    frontend_origins: list[str] = ["http://localhost:5173"]
    groq_api_key: str | None = None
    groq_model: str = "openai/gpt-oss-20b"
    groq_base_url: str = "https://api.groq.com/openai/v1"
    job_default_country: str = "in"
    remotive_enabled: bool = True
    remotive_base_url: str = "https://remotive.com/api/remote-jobs"
    jobicy_enabled: bool = True
    jobicy_base_url: str = "https://jobicy.com/api/v2/remote-jobs"
    arbeitnow_enabled: bool = True
    arbeitnow_base_url: str = "https://www.arbeitnow.com/api/job-board-api"
    greenhouse_enabled: bool = True
    lever_enabled: bool = True
    job_cache_ttl: int = 1800
    job_request_timeout: float = 15
    max_resume_bytes: int = 5_000_000
    judge0_base_url: str | None = "http://localhost:2358"
    judge0_request_timeout: float = 30
    judge0_api_key: str | None = None
    judge0_language_ids: dict[str, int] = {"c": 50, "cpp": 54, "csharp": 51, "java": 62, "python": 71}
    max_code_bytes: int = 50_000
    agent_enabled: bool = True
    agent_max_iterations: int = 5
    agent_tool_timeout_seconds: float = 30
    agent_max_tools_per_request: int = 10
    agent_max_result_items: int = 20

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", case_sensitive=False, extra="ignore")

    @field_validator("judge0_base_url", mode="before")
    @classmethod
    def default_judge0_url(cls, value):
        return value or "http://localhost:2358"

    @field_validator("frontend_origins", mode="before")
    @classmethod
    def split_origins(cls, value):
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def require_production_secret(self):
        if not self.debug and (len(self.secret_key) < 32 or "replace" in self.secret_key.lower()):
            raise ValueError("Set SECRET_KEY to at least 32 random characters before starting outside DEBUG mode.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
