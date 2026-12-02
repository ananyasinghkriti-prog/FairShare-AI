"""Projects, membership, invitations, milestones and the project timeline."""

import secrets
from datetime import timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.enums import InvitationStatus, ProjectRole, ProjectStatus
from app.models.profile import Profile
from app.models.project import Invitation, Project, ProjectEvent, ProjectMember
from app.schemas.projects import (
    InvitationCreate,
    InvitationOut,
    MemberOut,
    MemberUpdate,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
    ProjectCreate,
    ProjectEventOut,
    ProjectOut,
    ProjectUpdate,
)
from app.models.task import Milestone
from app.services.access import (
    audit,
    get_membership,
    get_project,
    is_admin,
    notify,
    record_event,
    require_manager,
    require_owner,
    require_view,
    utcnow,
)

router = APIRouter(tags=["projects"])

INVITATION_TTL = timedelta(days=14)


def _my_role(db: Session, project: Project, user: Profile) -> ProjectRole | None:
    if project.owner_id == user.id:
        return ProjectRole.OWNER
    if project.faculty_supervisor_id == user.id:
        return ProjectRole.FACULTY_SUPERVISOR
    membership = get_membership(db, project.id, user.id)
    return membership.role if membership else None


def _project_out(db: Session, project: Project, user: Profile) -> ProjectOut:
    item = ProjectOut.model_validate(project)
    item.my_role = _my_role(db, project, user)
    return item


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    if is_admin(user):
        projects = db.scalars(select(Project).order_by(Project.created_at.desc())).all()
    else:
        member_ids = db.scalars(
            select(ProjectMember.project_id).where(
                ProjectMember.profile_id == user.id, ProjectMember.is_active.is_(True)
            )
        ).all()
        conditions = [Project.owner_id == user.id, Project.faculty_supervisor_id == user.id]
        if member_ids:
            conditions.append(Project.id.in_(list(member_ids)))
        projects = db.scalars(
            select(Project).where(or_(*conditions)).order_by(Project.created_at.desc())
        ).all()
    return [_project_out(db, project, user) for project in projects]


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.faculty_supervisor_id and db.get(Profile, payload.faculty_supervisor_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supervisor profile not found.")
    project = Project(owner_id=user.id, **payload.model_dump())
    db.add(project)
    db.flush()
    db.add(ProjectMember(project_id=project.id, profile_id=user.id, role=ProjectRole.OWNER))
    record_event(db, project.id, user.id, "project.created", f"Project '{project.name}' created")
    audit(db, user.id, "project.create", "project", project.id)
    db.commit()
    db.refresh(project)
    return _project_out(db, project, user)


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project_detail(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return _project_out(db, project, user)


@router.patch("/projects/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    data = payload.model_dump(exclude_unset=True)
    if "faculty_supervisor_id" in data and data["faculty_supervisor_id"]:
        if db.get(Profile, data["faculty_supervisor_id"]) is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supervisor profile not found.")
    for key, value in data.items():
        setattr(project, key, value)
    record_event(db, project.id, user.id, "project.updated", f"Project '{project.name}' updated")
    audit(db, user.id, "project.update", "project", project.id)
    db.commit()
    db.refresh(project)
    return _project_out(db, project, user)


@router.post("/projects/{project_id}/archive", response_model=ProjectOut)
def archive_project(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    project.status = ProjectStatus.ARCHIVED
    record_event(db, project.id, user.id, "project.archived", f"Project '{project.name}' archived")
    db.commit()
    db.refresh(project)
    return _project_out(db, project, user)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_owner(db, project, user)
    audit(db, user.id, "project.delete", "project", project.id)
    db.delete(project)
    db.commit()


# --- Members -----------------------------------------------------------------


@router.get("/projects/{project_id}/members", response_model=list[MemberOut])
def list_members(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    members = db.scalars(
        select(ProjectMember).where(ProjectMember.project_id == project_id).order_by(ProjectMember.created_at)
    ).all()
    return [MemberOut.model_validate(member) for member in members]


@router.patch("/projects/{project_id}/members/{member_id}", response_model=MemberOut)
def update_member(
    project_id: str,
    member_id: str,
    payload: MemberUpdate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    member = db.get(ProjectMember, member_id)
    if member is None or member.project_id != project_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found.")
    data = payload.model_dump(exclude_unset=True)
    if member.profile_id == project.owner_id and data.get("role") not in (None, ProjectRole.OWNER):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The owner must keep the owner role.")
    for key, value in data.items():
        setattr(member, key, value)
    record_event(db, project.id, user.id, "member.updated", "Team member updated")
    db.commit()
    db.refresh(member)
    return MemberOut.model_validate(member)


@router.delete("/projects/{project_id}/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(
    project_id: str,
    member_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    member = db.get(ProjectMember, member_id)
    if member is None or member.project_id != project_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found.")
    if member.profile_id == project.owner_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The project owner cannot be removed.")
    record_event(db, project.id, user.id, "member.removed", "Team member removed")
    db.delete(member)
    db.commit()


# --- Invitations -------------------------------------------------------------


@router.post("/projects/{project_id}/invitations", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
def create_invitation(
    project_id: str,
    payload: InvitationCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    email = payload.email.strip().lower()

    existing_member = db.scalar(
        select(ProjectMember)
        .join(Profile, Profile.id == ProjectMember.profile_id)
        .where(ProjectMember.project_id == project_id, Profile.email == email)
    )
    if existing_member is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="That person is already on the team.")
    pending = db.scalar(
        select(Invitation).where(
            Invitation.project_id == project_id,
            Invitation.email == email,
            Invitation.status == InvitationStatus.PENDING,
        )
    )
    if pending is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An invitation is already pending.")

    invitation = Invitation(
        project_id=project_id,
        invited_by_id=user.id,
        email=email,
        token=secrets.token_urlsafe(32),
        role=payload.role,
        expires_at=utcnow() + INVITATION_TTL,
    )
    db.add(invitation)
    record_event(db, project.id, user.id, "invitation.created", f"Invitation sent to {email}")
    db.commit()
    db.refresh(invitation)
    result = InvitationOut.model_validate(invitation)
    result.invite_url = f"/invitations/{invitation.token}"
    return result


@router.get("/projects/{project_id}/invitations", response_model=list[InvitationOut])
def list_invitations(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    invitations = db.scalars(
        select(Invitation).where(Invitation.project_id == project_id).order_by(Invitation.created_at.desc())
    ).all()
    out = []
    for invitation in invitations:
        item = InvitationOut.model_validate(invitation)
        item.invite_url = f"/invitations/{invitation.token}"
        out.append(item)
    return out


@router.delete("/projects/{project_id}/invitations/{invitation_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_invitation(
    project_id: str,
    invitation_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    invitation = db.get(Invitation, invitation_id)
    if invitation is None or invitation.project_id != project_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found.")
    db.delete(invitation)
    db.commit()


@router.get("/invitations/mine", response_model=list[InvitationOut])
def my_invitations(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    invitations = db.scalars(
        select(Invitation)
        .where(Invitation.email == user.email.lower(), Invitation.status == InvitationStatus.PENDING)
        .order_by(Invitation.created_at.desc())
    ).all()
    out = []
    for invitation in invitations:
        item = InvitationOut.model_validate(invitation)
        item.invite_url = f"/invitations/{invitation.token}"
        out.append(item)
    return out


@router.post("/invitations/{token}/accept", response_model=MemberOut)
def accept_invitation(
    token: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    invitation = db.scalar(select(Invitation).where(Invitation.token == token))
    if invitation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found.")
    if invitation.status != InvitationStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This invitation is no longer active.")
    expires_at = invitation.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < utcnow():
        invitation.status = InvitationStatus.EXPIRED
        db.commit()
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="This invitation has expired.")
    if invitation.email.lower() != user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Sign in with the email address this invitation was sent to.",
        )

    project = get_project(db, invitation.project_id)
    membership = get_membership(db, project.id, user.id)
    if membership is None:
        membership = ProjectMember(project_id=project.id, profile_id=user.id, role=invitation.role)
        db.add(membership)
    invitation.status = InvitationStatus.ACCEPTED
    invitation.responded_at = utcnow()
    record_event(db, project.id, user.id, "invitation.accepted", f"{user.full_name} joined the project")
    notify(
        db,
        invitation.invited_by_id,
        "invitation.accepted",
        "Invitation accepted",
        f"{user.full_name} joined {project.name}.",
        project_id=project.id,
        link=f"/projects/{project.id}",
    )
    db.commit()
    db.refresh(membership)
    return MemberOut.model_validate(membership)


@router.post("/invitations/{token}/reject", status_code=status.HTTP_204_NO_CONTENT)
def reject_invitation(
    token: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    invitation = db.scalar(select(Invitation).where(Invitation.token == token))
    if invitation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found.")
    if invitation.email.lower() != user.email.lower():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This invitation is not addressed to you.")
    invitation.status = InvitationStatus.REJECTED
    invitation.responded_at = utcnow()
    db.commit()


# --- Milestones --------------------------------------------------------------


@router.get("/projects/{project_id}/milestones", response_model=list[MilestoneOut])
def list_milestones(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return db.scalars(
        select(Milestone).where(Milestone.project_id == project_id).order_by(Milestone.due_date)
    ).all()


@router.post("/projects/{project_id}/milestones", response_model=MilestoneOut, status_code=status.HTTP_201_CREATED)
def create_milestone(
    project_id: str,
    payload: MilestoneCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    milestone = Milestone(project_id=project_id, **payload.model_dump())
    db.add(milestone)
    db.flush()
    record_event(db, project.id, user.id, "milestone.created", f"Milestone '{milestone.title}' added")
    db.commit()
    db.refresh(milestone)
    return milestone


@router.patch("/milestones/{milestone_id}", response_model=MilestoneOut)
def update_milestone(
    milestone_id: str,
    payload: MilestoneUpdate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = db.get(Milestone, milestone_id)
    if milestone is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found.")
    project = get_project(db, milestone.project_id)
    require_manager(db, project, user)
    data = payload.model_dump(exclude_unset=True)
    completed = data.pop("completed", None)
    if completed is not None:
        milestone.completed_at = utcnow() if completed else None
        record_event(
            db,
            project.id,
            user.id,
            "milestone.completed" if completed else "milestone.reopened",
            f"Milestone '{milestone.title}' {'completed' if completed else 'reopened'}",
        )
    for key, value in data.items():
        setattr(milestone, key, value)
    db.commit()
    db.refresh(milestone)
    return milestone


# --- Timeline ----------------------------------------------------------------


@router.get("/projects/{project_id}/timeline", response_model=list[ProjectEventOut])
def project_timeline(
    project_id: str,
    category: str | None = None,
    actor_id: str | None = None,
    limit: int = 100,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    stmt = select(ProjectEvent).where(ProjectEvent.project_id == project_id)
    if category:
        stmt = stmt.where(ProjectEvent.event_type.like(f"{category}%"))
    if actor_id:
        stmt = stmt.where(ProjectEvent.actor_id == actor_id)
    stmt = stmt.order_by(ProjectEvent.occurred_at.desc()).limit(min(max(limit, 1), 500))
    return db.scalars(stmt).all()
