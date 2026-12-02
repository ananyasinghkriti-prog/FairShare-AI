"""Task, comment and history schemas."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import TaskPriority, TaskStatus

from app.schemas.refs import ProfileOut


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=300)
    description: str | None = None
    assignee_id: str | None = None
    milestone_id: str | None = None
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.TODO
    complexity: int = Field(default=3, ge=1, le=5)
    deadline: date | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=300)
    description: str | None = None
    assignee_id: str | None = None
    milestone_id: str | None = None
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    complexity: int | None = Field(default=None, ge=1, le=5)
    deadline: date | None = None


class TaskCommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


class TaskCommentOut(ORMModel):
    id: str
    task_id: str
    author_id: str
    body: str
    created_at: datetime
    author: ProfileOut | None = None


class TaskHistoryOut(ORMModel):
    id: str
    task_id: str
    actor_id: str | None = None
    from_status: str | None = None
    to_status: str | None = None
    note: str | None = None
    created_at: datetime


class TaskOut(ORMModel):
    id: str
    project_id: str
    milestone_id: str | None = None
    title: str
    description: str | None = None
    assignee_id: str | None = None
    created_by_id: str
    priority: TaskPriority
    status: TaskStatus
    complexity: int
    deadline: date | None = None
    completed_at: datetime | None = None
    verified_at: datetime | None = None
    verified_by_id: str | None = None
    created_at: datetime
    updated_at: datetime
    assignee: ProfileOut | None = None
    comment_count: int = 0
