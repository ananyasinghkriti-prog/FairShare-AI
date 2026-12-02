"""Contribution reading, recomputation and weight configuration."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.analytics.engine import validate_weights
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.profile import Profile
from app.schemas.analytics import ComputeRequest, ContributionOut, WeightIn, WeightOut
from app.services.access import get_project, record_event, require_manager, require_view
from app.services.contributions import (
    compute_project_contributions,
    get_weights,
    latest_records,
    set_weights,
)

router = APIRouter(tags=["contributions"])


def _out(db: Session, record) -> ContributionOut:
    item = ContributionOut.model_validate(record)
    profile = db.get(Profile, record.profile_id)
    item.profile_name = profile.full_name if profile else None
    return item


@router.get("/projects/{project_id}/contributions", response_model=list[ContributionOut])
def list_contributions(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return [_out(db, record) for record in latest_records(db, project_id)]


@router.post("/projects/{project_id}/contributions/compute", response_model=list[ContributionOut])
def compute_contributions(
    project_id: str,
    payload: ComputeRequest,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    records = compute_project_contributions(db, project, payload.period_start, payload.period_end)
    record_event(db, project.id, user.id, "contributions.computed", "Contribution scores recomputed")
    db.commit()
    return [_out(db, record) for record in records]


@router.get("/projects/{project_id}/contributions/weights", response_model=WeightOut)
def read_weights(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    values = get_weights(db, project_id)
    return WeightOut(project_id=project_id, **values)


@router.put("/projects/{project_id}/contributions/weights", response_model=WeightOut)
def write_weights(
    project_id: str,
    payload: WeightIn,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_manager(db, project, user)
    values = payload.model_dump()
    try:
        validate_weights(values)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    set_weights(db, project_id, values, user.id)
    record_event(db, project.id, user.id, "contributions.weights_updated", "Contribution weights updated")
    db.commit()
    return WeightOut(project_id=project_id, **get_weights(db, project_id))
