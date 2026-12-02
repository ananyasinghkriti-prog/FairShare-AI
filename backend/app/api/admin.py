"""Administrator-only user, organization and audit management."""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.audit import AuditLog
from app.models.enums import ProjectStatus, UserRole
from app.models.github import GitHubRepository
from app.models.profile import Profile
from app.models.project import Project
from app.models.task import Task
from app.schemas.analytics import AdminOverview
from app.schemas.refs import ProfileOut, RoleUpdate
from app.services.access import audit

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_roles(UserRole.ADMINISTRATOR))])


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    actor_id: str | None = None
    action: str
    entity_type: str
    entity_id: str | None = None
    details: str | None = None
    ip_address: str | None = None
    created_at: datetime


def _count(db: Session, model, *conditions) -> int:
    stmt = select(func.count()).select_from(model)
    if conditions:
        stmt = stmt.where(*conditions)
    return db.scalar(stmt) or 0


@router.get("/overview", response_model=AdminOverview)
def overview(db: Session = Depends(get_db)) -> AdminOverview:
    return AdminOverview(
        users=_count(db, Profile),
        students=_count(db, Profile, Profile.role == UserRole.STUDENT),
        faculty=_count(db, Profile, Profile.role == UserRole.FACULTY),
        administrators=_count(db, Profile, Profile.role == UserRole.ADMINISTRATOR),
        projects=_count(db, Project),
        active_projects=_count(db, Project, Project.status == ProjectStatus.ACTIVE),
        tasks=_count(db, Task),
        github_repositories=_count(db, GitHubRepository),
    )


@router.get("/users", response_model=list[ProfileOut])
def list_users(
    role: UserRole | None = None,
    q: str | None = None,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    stmt = select(Profile).order_by(Profile.created_at.desc())
    if role is not None:
        stmt = stmt.where(Profile.role == role)
    if q:
        stmt = stmt.where(Profile.full_name.ilike(f"%{q}%"))
    return db.scalars(stmt.limit(min(max(limit, 1), 500))).all()


@router.patch("/users/{profile_id}/role", response_model=ProfileOut)
def change_user_role(
    profile_id: str,
    payload: RoleUpdate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target = db.get(Profile, profile_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if target.id == user.id and payload.role != UserRole.ADMINISTRATOR:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot remove your own admin role.")
    target.role = payload.role
    audit(db, user.id, "user.role_change", "profile", target.id, details=payload.role.value)
    db.commit()
    db.refresh(target)
    return target


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(limit: int = 100, db: Session = Depends(get_db)):
    return db.scalars(
        select(AuditLog).order_by(AuditLog.created_at.desc()).limit(min(max(limit, 1), 500))
    ).all()
