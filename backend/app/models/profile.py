from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import UserRole, enum_column
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin


class Profile(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Application profile. id matches Supabase auth.users.id when Auth is configured."""

    __tablename__ = "profiles"

    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        "account_role", enum_column(UserRole, "user_role"), default=UserRole.STUDENT, nullable=False
    )
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    university_id: Mapped[str | None] = mapped_column(ForeignKey("universities.id", ondelete="SET NULL"))
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id", ondelete="SET NULL"))
    course: Mapped[str | None] = mapped_column(String(200))
    enrollment_number: Mapped[str | None] = mapped_column(String(80), index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    university = relationship("University")
    department = relationship("Department")
    github_account = relationship("GitHubAccount", back_populates="profile", uselist=False)
