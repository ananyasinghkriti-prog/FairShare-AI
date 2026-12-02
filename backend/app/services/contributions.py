"""Build contribution signals from stored records and persist scored results."""

from __future__ import annotations

import json
from datetime import datetime, time, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.analytics.engine import DEFAULT_WEIGHTS, MemberSignals, analyze_member
from app.core.config import get_settings
from app.models.contribution import ContributionRecord, ContributionWeight
from app.models.document import Document
from app.models.enums import ConfidenceLevel, TaskStatus
from app.models.github import (
    GitHubAccount,
    GitHubCommit,
    GitHubIssue,
    GitHubPullRequest,
    GitHubRepository,
    GitHubReview,
)
from app.models.project import Project, ProjectMember
from app.models.task import Milestone, Task, TaskComment
from app.services.access import utcnow


def get_weights(db: Session, project_id: str) -> dict[str, float]:
    row = db.scalar(select(ContributionWeight).where(ContributionWeight.project_id == project_id))
    if row is None:
        return dict(DEFAULT_WEIGHTS)
    return {
        "code": row.code,
        "tasks": row.tasks,
        "documentation": row.documentation,
        "collaboration": row.collaboration,
        "responsibilities": row.responsibilities,
    }


def set_weights(db: Session, project_id: str, values: dict[str, float], set_by_id: str) -> ContributionWeight:
    row = db.scalar(select(ContributionWeight).where(ContributionWeight.project_id == project_id))
    if row is None:
        row = ContributionWeight(project_id=project_id)
        db.add(row)
    for key, value in values.items():
        setattr(row, key, value)
    row.set_by_id = set_by_id
    db.commit()
    db.refresh(row)
    return row


def _period_start(project: Project, override: datetime | None) -> datetime:
    if override is not None:
        return override
    if project.start_date is not None:
        return datetime.combine(project.start_date, time.min, tzinfo=timezone.utc)
    return datetime(2000, 1, 1, tzinfo=timezone.utc)


def _period_end(override: datetime | None) -> datetime:
    return override or utcnow()


def build_signals(db: Session, project_id: str, profile_id: str, start: datetime, end: datetime) -> MemberSignals:
    commits = db.scalars(
        select(GitHubCommit).where(
            GitHubCommit.project_id == project_id,
            GitHubCommit.mapped_profile_id == profile_id,
            GitHubCommit.committed_at >= start,
            GitHubCommit.committed_at <= end,
        )
    ).all()
    pull_requests = db.scalars(
        select(GitHubPullRequest).where(
            GitHubPullRequest.project_id == project_id,
            GitHubPullRequest.mapped_profile_id == profile_id,
            GitHubPullRequest.opened_at >= start,
            GitHubPullRequest.opened_at <= end,
        )
    ).all()
    reviews = db.scalars(
        select(GitHubReview).where(
            GitHubReview.project_id == project_id,
            GitHubReview.mapped_profile_id == profile_id,
            GitHubReview.submitted_at >= start,
            GitHubReview.submitted_at <= end,
        )
    ).all()
    issues = db.scalars(
        select(GitHubIssue).where(
            GitHubIssue.project_id == project_id,
            GitHubIssue.mapped_profile_id == profile_id,
            GitHubIssue.state == "closed",
            GitHubIssue.closed_at >= start,
            GitHubIssue.closed_at <= end,
        )
    ).all()
    tasks = db.scalars(
        select(Task).where(Task.project_id == project_id, Task.assignee_id == profile_id)
    ).all()
    documents = db.scalars(
        select(Document).where(
            Document.project_id == project_id,
            Document.uploaded_by_id == profile_id,
            Document.created_at >= start,
            Document.created_at <= end,
        )
    ).all()
    comments = db.scalars(
        select(TaskComment)
        .join(Task, TaskComment.task_id == Task.id)
        .where(
            Task.project_id == project_id,
            TaskComment.author_id == profile_id,
            TaskComment.created_at >= start,
            TaskComment.created_at <= end,
        )
    ).all()
    milestones = db.scalars(
        select(Milestone).where(
            Milestone.project_id == project_id,
            Milestone.owner_id == profile_id,
            Milestone.completed_at.is_not(None),
        )
    ).all()

    reviewed_pr_ids = {
        review.pull_request_id
        for review in db.scalars(
            select(GitHubReview).where(GitHubReview.project_id == project_id)
        ).all()
    }
    linked = db.scalar(select(GitHubAccount).where(GitHubAccount.profile_id == profile_id)) is not None
    repositories = db.scalars(select(GitHubRepository).where(GitHubRepository.project_id == project_id)).all()
    sync_failed = any(repo.last_sync_status == "failed" for repo in repositories)

    def on_time(task: Task) -> bool | None:
        if task.completed_at is None or task.deadline is None:
            return None
        return task.completed_at.date() <= task.deadline

    return MemberSignals(
        commits=[
            {
                "additions": commit.additions,
                "deletions": commit.deletions,
                "files_changed": commit.files_changed,
                "is_merge": commit.is_merge,
                "message": commit.message,
            }
            for commit in commits
        ],
        pull_requests=[
            {
                "additions": pr.additions,
                "deletions": pr.deletions,
                "changed_files": pr.changed_files,
                "merged": pr.merged,
                "reviewed": pr.id in reviewed_pr_ids,
            }
            for pr in pull_requests
        ],
        reviews=[{"state": review.state} for review in reviews],
        issues_resolved=[{"number": issue.number} for issue in issues],
        tasks=[
            {
                "completed": task.status == TaskStatus.COMPLETED,
                "verified": task.verified_at is not None,
                "complexity": task.complexity,
                "on_time": on_time(task),
            }
            for task in tasks
        ],
        documents=[{"title": document.title} for document in documents],
        comments=[{"id": comment.id} for comment in comments],
        milestones_owned_completed=len(milestones),
        github_linked=linked,
        github_sync_failed=sync_failed,
    )


def _persist(
    db: Session,
    project_id: str,
    profile_id: str,
    start: datetime,
    end: datetime,
    result: dict,
) -> ContributionRecord:
    record = db.scalar(
        select(ContributionRecord).where(
            ContributionRecord.project_id == project_id,
            ContributionRecord.profile_id == profile_id,
            ContributionRecord.period_start == start,
            ContributionRecord.period_end == end,
        )
    )
    if record is None:
        record = ContributionRecord(
            project_id=project_id,
            profile_id=profile_id,
            period_start=start,
            period_end=end,
        )
        db.add(record)

    categories = result["categories"]
    record.code_score = categories["code"]["score"]
    record.task_score = categories["tasks"]["score"]
    record.documentation_score = categories["documentation"]["score"]
    record.collaboration_score = categories["collaboration"]["score"]
    record.responsibility_score = categories["responsibilities"]["score"]
    record.overall_score = result["overall_score"]
    record.confidence = ConfidenceLevel(result["confidence"])
    record.explanation = result["explanation"]
    record.evidence_json = json.dumps(categories)
    missing = [line for category in categories.values() for line in category.get("missing", [])]
    record.missing_evidence = json.dumps(missing) if missing else None
    record.computed_at = utcnow()
    return record


def compute_project_contributions(
    db: Session,
    project: Project,
    period_start: datetime | None = None,
    period_end: datetime | None = None,
) -> list[ContributionRecord]:
    start = _period_start(project, period_start)
    end = _period_end(period_end)
    weights = get_weights(db, project.id)
    members = db.scalars(
        select(ProjectMember).where(ProjectMember.project_id == project.id, ProjectMember.is_active.is_(True))
    ).all()
    records = []
    for member in members:
        signals = build_signals(db, project.id, member.profile_id, start, end)
        result = analyze_member(signals, weights)
        records.append(_persist(db, project.id, member.profile_id, start, end, result))
    db.commit()
    for record in records:
        db.refresh(record)
    return records


def latest_records(db: Session, project_id: str) -> list[ContributionRecord]:
    records = db.scalars(
        select(ContributionRecord)
        .where(ContributionRecord.project_id == project_id)
        .order_by(ContributionRecord.computed_at.desc())
    ).all()
    latest: dict[str, ContributionRecord] = {}
    for record in records:
        if record.profile_id not in latest:
            latest[record.profile_id] = record
    return list(latest.values())


def storage_configured() -> bool:
    settings = get_settings()
    return bool(settings.supabase_url and settings.supabase_service_role_key)
