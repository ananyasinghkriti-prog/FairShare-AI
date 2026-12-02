from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class GitHubAccount(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A user's connected GitHub identity.

    Column names follow the original hand-built schema; the Python attribute
    names stay as the application expects them.
    """

    __tablename__ = "github_connections"
    __table_args__ = (UniqueConstraint("github_user_id", name="uq_github_user_id"),)

    profile_id: Mapped[str] = mapped_column("user_id", ForeignKey("profiles.id", ondelete="CASCADE"), unique=True)
    github_user_id: Mapped[int] = mapped_column(Integer, nullable=False)
    login: Mapped[str] = mapped_column("github_username", String(80), nullable=False, index=True)
    encrypted_access_token: Mapped[str] = mapped_column("access_token_encrypted", Text, nullable=False)
    scopes: Mapped[str | None] = mapped_column(String(400))
    token_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_validated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        "connected_at", DateTime(timezone=True), server_default=func.now(), default=utcnow
    )

    profile = relationship("Profile", back_populates="github_account")


class GitHubRepository(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "github_repositories"
    __table_args__ = (UniqueConstraint("project_id", "repository_name", name="uq_project_repo"),)

    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    connected_by_id: Mapped[str] = mapped_column(ForeignKey("profiles.id", ondelete="RESTRICT"))
    github_repo_id: Mapped[int] = mapped_column(Integer, nullable=False)
    full_name: Mapped[str] = mapped_column("repository_name", String(200), nullable=False)
    html_url: Mapped[str] = mapped_column("repository_url", String(500), nullable=False)
    default_branch: Mapped[str | None] = mapped_column(String(80))
    is_private: Mapped[bool] = mapped_column(Boolean, default=False)
    webhook_id: Mapped[int | None] = mapped_column(Integer)
    last_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_sync_error: Mapped[str | None] = mapped_column(Text)
    last_sync_status: Mapped[str] = mapped_column(String(40), default="never")
    created_at: Mapped[datetime] = mapped_column(
        "connected_at", DateTime(timezone=True), server_default=func.now(), default=utcnow
    )


class GitHubIdentityMap(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Maps a GitHub login or commit email to a ChainedLens profile. Manual verification allowed."""

    __tablename__ = "github_identity_maps"
    __table_args__ = (UniqueConstraint("project_id", "github_login", "commit_email", name="uq_identity_map"),)

    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))
    github_login: Mapped[str | None] = mapped_column(String(80), index=True)
    commit_email: Mapped[str | None] = mapped_column(String(255), index=True)
    commit_name: Mapped[str | None] = mapped_column(String(200))
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    verified_by_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))
    confidence: Mapped[str] = mapped_column(String(40), default="estimated")


class GitHubCommit(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "github_commits"
    __table_args__ = (UniqueConstraint("repository_id", "sha", name="uq_commit_sha"),)

    repository_id: Mapped[str] = mapped_column(ForeignKey("github_repositories.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    mapped_profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"), index=True)
    sha: Mapped[str] = mapped_column(String(40), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    author_login: Mapped[str | None] = mapped_column(String(80), index=True)
    author_name: Mapped[str | None] = mapped_column(String(200))
    author_email: Mapped[str | None] = mapped_column(String(255), index=True)
    committed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    additions: Mapped[int] = mapped_column(Integer, default=0)
    deletions: Mapped[int] = mapped_column(Integer, default=0)
    files_changed: Mapped[int] = mapped_column(Integer, default=0)
    is_merge: Mapped[bool] = mapped_column(Boolean, default=False)
    html_url: Mapped[str | None] = mapped_column(String(500))


class GitHubPullRequest(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "github_pull_requests"
    __table_args__ = (UniqueConstraint("repository_id", "number", name="uq_pr_number"),)

    repository_id: Mapped[str] = mapped_column(ForeignKey("github_repositories.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    mapped_profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"), index=True)
    number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    body: Mapped[str | None] = mapped_column(Text)
    author_login: Mapped[str | None] = mapped_column(String(80))
    state: Mapped[str] = mapped_column(String(40), index=True)
    merged: Mapped[bool] = mapped_column(Boolean, default=False)
    additions: Mapped[int] = mapped_column(Integer, default=0)
    deletions: Mapped[int] = mapped_column(Integer, default=0)
    changed_files: Mapped[int] = mapped_column(Integer, default=0)
    html_url: Mapped[str | None] = mapped_column(String(500))
    opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    merged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class GitHubReview(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "github_reviews"
    __table_args__ = (UniqueConstraint("github_review_id", name="uq_github_review_id"),)

    pull_request_id: Mapped[str] = mapped_column(ForeignKey("github_pull_requests.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    mapped_profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))
    github_review_id: Mapped[int] = mapped_column(Integer, nullable=False)
    author_login: Mapped[str | None] = mapped_column(String(80))
    state: Mapped[str] = mapped_column(String(40))
    body: Mapped[str | None] = mapped_column(Text)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class GitHubIssue(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "github_issues"
    __table_args__ = (UniqueConstraint("repository_id", "number", name="uq_issue_number"),)

    repository_id: Mapped[str] = mapped_column(ForeignKey("github_repositories.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    mapped_profile_id: Mapped[str | None] = mapped_column(ForeignKey("profiles.id", ondelete="SET NULL"))
    number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    body: Mapped[str | None] = mapped_column(Text)
    author_login: Mapped[str | None] = mapped_column(String(80))
    assignee_login: Mapped[str | None] = mapped_column(String(80))
    state: Mapped[str] = mapped_column(String(40), index=True)
    html_url: Mapped[str | None] = mapped_column(String(500))
    opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
