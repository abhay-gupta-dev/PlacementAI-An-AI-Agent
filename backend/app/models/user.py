from datetime import datetime

from sqlalchemy import DateTime, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    preferred_location: Mapped[str] = mapped_column(String(160), default="India", nullable=False)
    target_role: Mapped[str] = mapped_column(String(160), default="Software Engineer", nullable=False)
    coding_level: Mapped[str] = mapped_column(String(24), default="beginner", nullable=False)
    experience_level: Mapped[str] = mapped_column(String(24), default="student", nullable=False)
    preferred_job_types: Mapped[list[str]] = mapped_column(JSON, default=lambda: ["full_time", "internship"], nullable=False)
    graduation_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    profile_links: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    profile_photo: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
