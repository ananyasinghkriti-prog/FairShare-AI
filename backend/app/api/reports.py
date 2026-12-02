"""Generated report records and PDF download."""

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.profile import Profile
from app.models.report import GeneratedReport
from app.reports.generator import generate_project_report
from app.schemas.analytics import ReportCreate, ReportOut
from app.services.access import get_project, record_event, require_manager, require_view

router = APIRouter(tags=["reports"])


@router.get("/projects/{project_id}/reports", response_model=list[ReportOut])
def list_reports(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return db.scalars(
        select(GeneratedReport)
        .where(GeneratedReport.project_id == project_id)
        .order_by(GeneratedReport.created_at.desc())
    ).all()


@router.post("/projects/{project_id}/reports", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def create_report(
    project_id: str,
    payload: ReportCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    settings = get_settings()
    storage_path, _summary = generate_project_report(
        db,
        project,
        user,
        report_type=payload.report_type,
        subject_profile_id=payload.subject_profile_id,
        period_start=payload.period_start,
        period_end=payload.period_end,
        output_dir=settings.reports_dir,
    )
    report = GeneratedReport(
        project_id=project_id,
        generated_by_id=user.id,
        subject_profile_id=payload.subject_profile_id,
        report_type=payload.report_type,
        storage_path=storage_path,
        period_start=payload.period_start,
        period_end=payload.period_end,
    )
    db.add(report)
    record_event(db, project.id, user.id, "report.generated", f"{payload.report_type.capitalize()} report generated")
    db.commit()
    db.refresh(report)
    return report


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = db.get(GeneratedReport, report_id)
    if report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    project = get_project(db, report.project_id)
    require_view(db, project, user)
    path = Path(report.storage_path)
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="The report file is no longer available.")
    return FileResponse(path, media_type="application/pdf", filename=path.name)
