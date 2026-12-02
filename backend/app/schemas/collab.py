"""Documents, evidence and notification schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ProjectRole


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class DocumentCreate(BaseModel):
    title: str = Field(min_length=2, max_length=300)
    category: str = Field(default="supporting", max_length=80)
    storage_path: str = Field(min_length=1, max_length=500)
    mime_type: str = Field(min_length=1, max_length=120)
    size_bytes: int = Field(default=0, ge=0)
    description: str | None = None


class DocumentOut(ORMModel):
    id: str
    project_id: str
    uploaded_by_id: str
    title: str
    category: str
    storage_path: str
    mime_type: str
    size_bytes: int
    description: str | None = None
    created_at: datetime


class EvidenceCreate(BaseModel):
    source: str = Field(min_length=2, max_length=80)
    title: str = Field(min_length=2, max_length=300)
    task_id: str | None = None
    document_id: str | None = None
    profile_id: str | None = None
    url: str | None = Field(default=None, max_length=500)
    notes: str | None = None


class EvidenceOut(ORMModel):
    id: str
    project_id: str
    profile_id: str | None = None
    task_id: str | None = None
    document_id: str | None = None
    source: str
    title: str
    url: str | None = None
    notes: str | None = None
    verified: bool
    verified_by_id: str | None = None
    created_at: datetime


class NotificationOut(ORMModel):
    id: str
    recipient_id: str
    project_id: str | None = None
    kind: str
    title: str
    body: str
    link: str | None = None
    is_read: bool
    read_at: datetime | None = None
    created_at: datetime


class MemberRoleHint(BaseModel):
    """Used only to echo back an accepted invitation role."""

    role: ProjectRole
