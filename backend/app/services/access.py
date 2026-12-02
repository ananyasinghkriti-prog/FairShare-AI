"""Shared helpers: project access control, events, notifications and audit logging."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.audit import AuditLog
from app.models.enums import ProjectRole, ProjectVisibility, UserRole
from app.models.notification import Notification
from app.models.profile import Profile
from app.models.project import Project, ProjectEvent, ProjectMember

MANAGER_ROLES = {ProjectRole.OWNER, ProjectRole.TEAM_LEAD}


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def is_admin(user: Profile) -> bool:
    return user.role == UserRole.ADMINISTRATOR


def get_project(db: Session, project_id: str) -> Project:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return project


def get_membership(db: Session, project_id: str, profile_id: str) -> ProjectMember | None:
    return db.scalar(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.profile_id == profile_id,
            ProjectMember.is_active.is_(True),
        )
    )


def can_view(db: Session, project: Project, user: Profile) -> bool:
    if is_admin(user):
        return True
    if project.visibility == ProjectVisibility.PUBLIC:
        return True
    if project.owner_id == user.id or project.faculty_supervisor_id == user.id:
        return True
    return get_membership(db, project.id, user.id) is not None


def require_view(db: Session, project: Project, user: Profile) -> None:
    if not can_view(db, project, user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot access this project.")


def require_manager(db: Session, project: Project, user: Profile) -> None:
    if is_admin(user) or project.owner_id == user.id:
        return
    membership = get_membership(db, project.id, user.id)
    if membership and membership.role in MANAGER_ROLES:
        return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project manager role required.")


def require_owner(db: Session, project: Project, user: Profile) -> None:
    if is_admin(user) or project.owner_id == user.id:
        return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the project owner can do this.")


def require_contributor(db: Session, project: Project, user: Profile) -> None:
    """Any active member except a read-only viewer, plus owner, manager and admin."""
    if is_admin(user) or project.owner_id == user.id:
        return
    membership = get_membership(db, project.id, user.id)
    if membership is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project membership required.")
    if membership.role == ProjectRole.VIEWER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Viewers cannot modify project work.")


def record_event(
    db: Session,
    project_id: str,
    actor_id: str | None,
    event_type: str,
    title: str,
    payload: dict[str, Any] | None = None,
    occurred_at: datetime | None = None,
) -> ProjectEvent:
    event = ProjectEvent(
        project_id=project_id,
        actor_id=actor_id,
        event_type=event_type,
        title=title,
        payload_json=json.dumps(payload) if payload is not None else None,
        occurred_at=occurred_at or utcnow(),
    )
    db.add(event)
    return event


def notify(
    db: Session,
    recipient_id: str,
    kind: str,
    title: str,
    body: str,
    project_id: str | None = None,
    link: str | None = None,
) -> Notification:
    notification = Notification(
        recipient_id=recipient_id,
        project_id=project_id,
        kind=kind,
        title=title,
        body=body,
        link=link,
    )
    db.add(notification)
    return notification


def audit(
    db: Session,
    actor_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    details: str | None = None,
    ip_address: str | None = None,
) -> AuditLog:
    entry = AuditLog(
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
        ip_address=ip_address,
    )
    db.add(entry)
    return entry
