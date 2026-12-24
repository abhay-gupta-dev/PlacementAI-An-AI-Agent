from typing import Literal

from pydantic import AnyHttpUrl, BaseModel, EmailStr, Field


class ProfileLink(BaseModel):
    label: str = Field(min_length=1, max_length=60)
    url: AnyHttpUrl


class ProfileLinksUpdate(BaseModel):
    profile_links: list[ProfileLink] = Field(max_length=30)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    preferred_location: str = Field(default="India", min_length=1, max_length=160)
    target_role: str = Field(default="Software Engineer", min_length=1, max_length=160)
    coding_level: str = Field(default="beginner", pattern="^(beginner|intermediate|advanced)$")
    experience_level: str = Field(default="student", pattern="^(student|internship|fresher|early_career)$")
    preferred_job_types: list[Literal["full_time", "internship", "contract"]] = Field(default_factory=lambda: ["full_time", "internship"], max_length=3)
    graduation_year: int | None = Field(default=None, ge=2020, le=2040)
    skills: list[str] = Field(default_factory=list, max_length=80)
    profile_links: list[ProfileLink] | None = Field(default=None, max_length=30)


class ProfileResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    preferred_location: str
    target_role: str
    coding_level: str
    experience_level: str
    preferred_job_types: list[str]
    graduation_year: int | None
    skills: list[str]
    profile_links: list[ProfileLink] = Field(default_factory=list)
