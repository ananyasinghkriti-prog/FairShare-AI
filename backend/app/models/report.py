from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin


class FacultyReview(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "faculty_reviews"

    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    faculty_id: Mapped[str] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    subject_profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))
    kind: Mapped[str] = mapped_column(String(40), default="feedback")
    body: Mapped[str] = mapped_column(Text, nullable=False)
    requests_clarification: Mapped[bool] = mapped_column(Boolean, default=False)


class GeneratedReport(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "generated_reports"

    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    generated_by_id: Mapped[str] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    subject_profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))
    report_type: Mapped[str] = mapped_column(String(40), default="team")
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)
    period_start: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    period_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    faculty_reviewed: Mapped[bool] = mapped_column(Boolean, default=False)
    disclaimer: Mapped[str] = mapped_column(
        Text,
        default=(
            "Contribution scores are decision-support indicators, not definitive "
            "measures of student ability or effort."
        ),
    )
