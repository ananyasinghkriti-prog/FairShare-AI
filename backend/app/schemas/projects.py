"""Project, membership, invitation, milestone and timeline schemas."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import InvitationStatus, ProjectRole, ProjectStatus, ProjectVisibility

from app.schemas.refs import ProfileOut


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    description: str | None = None
    subject: str | None = Field(default=None, max_length=200)
    department_id: str | None = None
    faculty_supervisor_id: str | None = None
    start_date: date | None = None
    deadline: date | None = None
    github_repo_url: str | None = Field(default=None, max_length=500)
    visibility: ProjectVisibility = ProjectVisibility.PRIVATE


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    subject: str | None = Field(default=None, max_length=200)
    department_id: str | None = None
    faculty_supervisor_id: str | None = None
    start_date: date | None = None
    deadline: date | None = None
    github_repo_url: str | None = Field(default=None, max_length=500)
    visibility: ProjectVisibility | None = None
    status: ProjectStatus | None = None


class ProjectOut(ORMModel):
    id: str
    name: str
    description: str | None = None
    subject: str | None = None
    department_id: str | None = None
    faculty_supervisor_id: str | None = None
    owner_id: str
    start_date: date | None = None
    deadline: date | None = None
    github_repo_url: str | None = None
    visibility: ProjectVisibility
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime
    my_role: ProjectRole | None = None


class MemberOut(ORMModel):
    id: str
    project_id: str
    profile_id: str
    role: ProjectRole
    responsibilities: str | None = None
    is_active: bool
    created_at: datetime
    profile: ProfileOut | None = None


class MemberUpdate(BaseModel):
    role: ProjectRole | None = None
    responsibilities: str | None = None
    is_active: bool | None = None


class InvitationCreate(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    role: ProjectRole = ProjectRole.DEVELOPER


class InvitationOut(ORMModel):
    id: str
    project_id: str
    email: str
    role: ProjectRole
    status: InvitationStatus
    token: str
    expires_at: datetime
    created_at: datetime
    invite_url: str | None = None


class MilestoneCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = None
    due_date: date | None = None
    owner_id: str | None = None


class MilestoneUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    due_date: date | None = None
    owner_id: str | None = None
    completed: bool | None = None


class MilestoneOut(ORMModel):
    id: str
    project_id: str
    title: str
    description: str | None = None
    due_date: date | None = None
    completed_at: datetime | None = None
    owner_id: str | None = None
    created_at: datetime


class ProjectEventOut(ORMModel):
    id: str
    project_id: str
    actor_id: str | None = None
    event_type: str
    title: str
    payload_json: str | None = None
    occurred_at: datetime
