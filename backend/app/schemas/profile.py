from typing import Literal
import base64
import binascii

from pydantic import AnyHttpUrl, BaseModel, EmailStr, Field, field_validator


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
    profile_photo: str | None = Field(default=None, max_length=1_400_100)

    @field_validator('profile_photo')
    @classmethod
    def validate_profile_photo(cls, value):
        if value is None:
            return value
        header, separator, encoded = value.partition(',')
        if not separator or header not in {'data:image/jpeg;base64', 'data:image/png;base64', 'data:image/webp;base64'}:
            raise ValueError('Profile photo must be a JPEG, PNG or WebP data URL.')
        try:
            image = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('Profile photo data is invalid.') from exc
        if not image or len(image) > 1_000_000:
            raise ValueError('Profile photo must be between 1 byte and 1 MB.')
        return value


class ProfilePhotoUpdate(BaseModel):
    profile_photo: str | None = Field(..., max_length=1_400_100)

    @field_validator('profile_photo')
    @classmethod
    def validate_profile_photo(cls, value):
        if value is None:
            return value
        header, separator, encoded = value.partition(',')
        if not separator or header not in {'data:image/jpeg;base64', 'data:image/png;base64', 'data:image/webp;base64'}:
            raise ValueError('Profile photo must be a JPEG, PNG or WebP data URL.')
        try:
            image = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('Profile photo data is invalid.') from exc
        if not image or len(image) > 1_000_000:
            raise ValueError('Profile photo must be between 1 byte and 1 MB.')
        return value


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
    profile_photo: str | None = None
