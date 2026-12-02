from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import ConfidenceLevel, enum_column
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin


class ContributionWeight(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "contribution_weights"
    __table_args__ = (UniqueConstraint("project_id", name="uq_weights_project"),)

    project_id: Mapped[str | None] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    code: Mapped[float] = mapped_column(Float, default=0.35)
    tasks: Mapped[float] = mapped_column(Float, default=0.25)
    documentation: Mapped[float] = mapped_column(Float, default=0.15)
    collaboration: Mapped[float] = mapped_column(Float, default=0.15)
    responsibilities: Mapped[float] = mapped_column(Float, default=0.10)
    set_by_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))


class ContributionRecord(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "contribution_records"
    __table_args__ = (
        UniqueConstraint("project_id", "profile_id", "period_start", "period_end", name="uq_contribution_period"),
        CheckConstraint("overall_score >= 0", name="ck_score_non_negative"),
    )

    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    profile_id: Mapped[str] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    code_score: Mapped[float] = mapped_column(Float, default=0)
    task_score: Mapped[float] = mapped_column(Float, default=0)
    documentation_score: Mapped[float] = mapped_column(Float, default=0)
    collaboration_score: Mapped[float] = mapped_column(Float, default=0)
    responsibility_score: Mapped[float] = mapped_column(Float, default=0)
    overall_score: Mapped[float] = mapped_column(Float, default=0)
    confidence: Mapped[ConfidenceLevel] = mapped_column(
        enum_column(ConfidenceLevel, "confidence_level"),
        default=ConfidenceLevel.MEASURED,
    )
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_json: Mapped[str] = mapped_column(Text, nullable=False)
    missing_evidence: Mapped[str | None] = mapped_column(Text)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
