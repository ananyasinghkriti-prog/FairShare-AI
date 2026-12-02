from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.enums import UserRole
from app.models.org import Department, University
from app.models.profile import Profile
from app.schemas.refs import DepartmentCreate, DepartmentOut, UniversityCreate, UniversityOut
from app.services.access import audit

router = APIRouter(prefix="/org", tags=["org"])


@router.get("/universities", response_model=list[UniversityOut])
def list_universities(_: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(University).order_by(University.name)).all()


@router.post("/universities", response_model=UniversityOut, status_code=status.HTTP_201_CREATED)
def create_university(
    payload: UniversityCreate,
    user: Profile = Depends(require_roles(UserRole.ADMINISTRATOR)),
    db: Session = Depends(get_db),
):
    if db.scalar(select(University).where(University.slug == payload.slug)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="That university slug already exists.")
    university = University(**payload.model_dump())
    db.add(university)
    db.flush()
    audit(db, user.id, "university.create", "university", university.id)
    db.commit()
    db.refresh(university)
    return university


@router.get("/departments", response_model=list[DepartmentOut])
def list_departments(
    university_id: str | None = None,
    _: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Department).order_by(Department.name)
    if university_id is not None:
        stmt = stmt.where(Department.university_id == university_id)
    return db.scalars(stmt).all()


@router.post("/departments", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
def create_department(
    payload: DepartmentCreate,
    user: Profile = Depends(require_roles(UserRole.ADMINISTRATOR)),
    db: Session = Depends(get_db),
):
    if db.get(University, payload.university_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="University not found.")
    department = Department(**payload.model_dump())
    db.add(department)
    db.flush()
    audit(db, user.id, "department.create", "department", department.id)
    db.commit()
    db.refresh(department)
    return department
