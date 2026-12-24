from pydantic import BaseModel, Field, HttpUrl


class SaveJobRequest(BaseModel):
    source: str = Field(min_length=1, max_length=40)
    external_id: str | None = Field(default=None, max_length=160)
    title: str = Field(min_length=1, max_length=240)
    company: str = Field(min_length=1, max_length=200)
    location: str = Field(default="Not specified", max_length=200)
    job_url: HttpUrl


class JobStatusUpdate(BaseModel):
    status: str = Field(pattern="^(saved|applied|interviewing|rejected|offer|archived)$")
