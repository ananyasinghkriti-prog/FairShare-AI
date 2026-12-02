"""Faculty supervision views and review annotations."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.enums import ProjectRole, UserRole
from app.models.profile import Profile
from app.models.project import Project
from app.models.report import FacultyReview
from app.schemas.analytics import FacultyReviewCreate, FacultyReviewOut
from app.schemas.projects import ProjectOut
from app.services.access import get_project, is_admin, notify, record_event, require_view

router = APIRouter(tags=["faculty"])


@router.get("/faculty/projects", response_model=list[ProjectOut])
def faculty_projects(
    user: Profile = Depends(require_roles(UserRole.FACULTY, UserRole.ADMINISTRATOR)),
    db: Session = Depends(get_db),
):
    projects = db.scalars(
        select(Project).where(Project.faculty_supervisor_id == user.id).order_by(Project.created_at.desc())
    ).all()
    out = []
    for project in projects:
        item = ProjectOut.model_validate(project)
        item.my_role = ProjectRole.FACULTY_SUPERVISOR
        out.append(item)
    return out


@router.get("/projects/{project_id}/faculty-reviews", response_model=list[FacultyReviewOut])
def list_faculty_reviews(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return db.scalars(
        select(FacultyReview)
        .where(FacultyReview.project_id == project_id)
        .order_by(FacultyReview.created_at.desc())
    ).all()


@router.post("/projects/{project_id}/faculty-reviews", response_model=FacultyReviewOut, status_code=status.HTTP_201_CREATED)
def create_faculty_review(
    project_id: str,
    payload: FacultyReviewCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    if not is_admin(user) and project.faculty_supervisor_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assigned faculty supervisor can add reviews.",
        )
    review = FacultyReview(
        project_id=project_id,
        faculty_id=user.id,
        subject_profile_id=payload.subject_profile_id,
        kind=payload.kind,
        body=payload.body.strip(),
        requests_clarification=payload.requests_clarification,
    )
    db.add(review)
    record_event(
        db,
        project.id,
        user.id,
        "faculty.review",
        "Faculty feedback added" if not payload.requests_clarification else "Faculty clarification requested",
    )
    if payload.subject_profile_id:
        notify(
            db,
            payload.subject_profile_id,
            "faculty.feedback",
            "Faculty feedback",
            f"{user.full_name} left feedback on {project.name}.",
            project_id=project.id,
            link=f"/projects/{project.id}",
        )
    db.commit()
    db.refresh(review)
    return review
