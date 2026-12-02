"""Profile and organization schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import UserRole


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ProfileOut(ORMModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    avatar_url: str | None = None
    university_id: str | None = None
    department_id: str | None = None
    course: str | None = None
    enrollment_number: str | None = None
    is_active: bool
    created_at: datetime
    last_seen_at: datetime | None = None


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=200)
    course: str | None = Field(default=None, max_length=200)
    enrollment_number: str | None = Field(default=None, max_length=80)
    avatar_url: str | None = Field(default=None, max_length=500)
    university_id: str | None = None
    department_id: str | None = None


class RoleUpdate(BaseModel):
    role: UserRole


class UniversityCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=80)
    country: str | None = Field(default=None, max_length=80)


class UniversityOut(ORMModel):
    id: str
    name: str
    slug: str
    country: str | None = None


class DepartmentCreate(BaseModel):
    university_id: str
    name: str = Field(min_length=2, max_length=200)
    code: str | None = Field(default=None, max_length=40)


class DepartmentOut(ORMModel):
    id: str
    university_id: str
    name: str
    code: str | None = None
