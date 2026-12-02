"""Contribution, weight, report and faculty-review schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ConfidenceLevel


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class WeightIn(BaseModel):
    code: float = Field(ge=0, le=1)
    tasks: float = Field(ge=0, le=1)
    documentation: float = Field(ge=0, le=1)
    collaboration: float = Field(ge=0, le=1)
    responsibilities: float = Field(ge=0, le=1)


class WeightOut(WeightIn):
    project_id: str | None = None
    set_by_id: str | None = None
    updated_at: datetime | None = None


class ComputeRequest(BaseModel):
    period_start: datetime | None = None
    period_end: datetime | None = None


class ContributionOut(ORMModel):
    id: str
    project_id: str
    profile_id: str
    period_start: datetime
    period_end: datetime
    code_score: float
    task_score: float
    documentation_score: float
    collaboration_score: float
    responsibility_score: float
    overall_score: float
    confidence: ConfidenceLevel
    explanation: str
    evidence_json: str
    missing_evidence: str | None = None
    computed_at: datetime
    profile_name: str | None = None


class ReportCreate(BaseModel):
    report_type: str = Field(default="team", max_length=40)
    subject_profile_id: str | None = None
    period_start: datetime | None = None
    period_end: datetime | None = None


class ReportOut(ORMModel):
    id: str
    project_id: str
    generated_by_id: str
    subject_profile_id: str | None = None
    report_type: str
    storage_path: str
    period_start: datetime | None = None
    period_end: datetime | None = None
    faculty_reviewed: bool
    disclaimer: str
    created_at: datetime


class FacultyReviewCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)
    subject_profile_id: str | None = None
    kind: str = Field(default="feedback", max_length=40)
    requests_clarification: bool = False


class FacultyReviewOut(ORMModel):
    id: str
    project_id: str
    faculty_id: str
    subject_profile_id: str | None = None
    kind: str
    body: str
    requests_clarification: bool
    created_at: datetime


class AdminOverview(BaseModel):
    users: int
    students: int
    faculty: int
    administrators: int
    projects: int
    active_projects: int
    tasks: int
    github_repositories: int
