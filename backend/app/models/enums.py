import enum

from sqlalchemy import Enum as SAEnum


def enum_column(enum_cls, name: str) -> SAEnum:
    """Text-backed enum column.

    The Supabase schema stores enum values as text guarded by CHECK constraints,
    so native Postgres enum types must not be created. The member *value* is
    persisted (not the member name) so the stored text matches those constraints.
    """
    return SAEnum(
        enum_cls,
        name=name,
        native_enum=False,
        values_callable=lambda cls: [member.value for member in cls],
    )


class UserRole(str, enum.Enum):
    STUDENT = "student"
    FACULTY = "faculty"
    ADMINISTRATOR = "administrator"


class ProjectRole(str, enum.Enum):
    OWNER = "owner"
    TEAM_LEAD = "team_lead"
    DEVELOPER = "developer"
    DESIGNER = "designer"
    RESEARCHER = "researcher"
    DOCUMENTATION_LEAD = "documentation_lead"
    VIEWER = "viewer"
    FACULTY_SUPERVISOR = "faculty_supervisor"


class ProjectStatus(str, enum.Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class ProjectVisibility(str, enum.Enum):
    PRIVATE = "private"
    UNIVERSITY = "university"
    PUBLIC = "public"


class InvitationStatus(str, enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXPIRED = "expired"


class TaskStatus(str, enum.Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    UNDER_REVIEW = "under_review"
    COMPLETED = "completed"
    BLOCKED = "blocked"


class TaskPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ConfidenceLevel(str, enum.Enum):
    MEASURED = "measured"
    VERIFIED = "verified"
    ESTIMATED = "estimated"
    MISSING_EVIDENCE = "missing_evidence"
