"""Documents, supporting evidence and in-app notifications."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.document import Document, Evidence
from app.models.notification import Notification
from app.models.profile import Profile
from app.schemas.collab import (
    DocumentCreate,
    DocumentOut,
    EvidenceCreate,
    EvidenceOut,
    NotificationOut,
)
from app.services.access import (
    get_project,
    record_event,
    require_contributor,
    require_manager,
    require_view,
    utcnow,
)

router = APIRouter(tags=["collaboration"])


@router.get("/projects/{project_id}/documents", response_model=list[DocumentOut])
def list_documents(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return db.scalars(
        select(Document).where(Document.project_id == project_id).order_by(Document.created_at.desc())
    ).all()


@router.post("/projects/{project_id}/documents", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def create_document(
    project_id: str,
    payload: DocumentCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Registers document metadata. Binary uploads require Supabase Storage to be configured."""
    project = get_project(db, project_id)
    require_contributor(db, project, user)
    document = Document(project_id=project_id, uploaded_by_id=user.id, **payload.model_dump())
    db.add(document)
    db.flush()
    record_event(db, project.id, user.id, "document.uploaded", f"Document '{document.title}' added")
    db.commit()
    db.refresh(document)
    return document


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: str, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    project = get_project(db, document.project_id)
    if document.uploaded_by_id != user.id:
        require_manager(db, project, user)
    db.delete(document)
    db.commit()


@router.get("/projects/{project_id}/evidence", response_model=list[EvidenceOut])
def list_evidence(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    return db.scalars(
        select(Evidence).where(Evidence.project_id == project_id).order_by(Evidence.created_at.desc())
    ).all()


@router.post("/projects/{project_id}/evidence", response_model=EvidenceOut, status_code=status.HTTP_201_CREATED)
def create_evidence(
    project_id: str,
    payload: EvidenceCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_contributor(db, project, user)
    evidence = Evidence(
        project_id=project_id,
        profile_id=payload.profile_id or user.id,
        **payload.model_dump(exclude={"profile_id"}),
    )
    db.add(evidence)
    db.flush()
    record_event(db, project.id, user.id, "evidence.added", f"Evidence '{evidence.title}' added")
    db.commit()
    db.refresh(evidence)
    return evidence


@router.post("/evidence/{evidence_id}/verify", response_model=EvidenceOut)
def verify_evidence(
    evidence_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    evidence = db.get(Evidence, evidence_id)
    if evidence is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence not found.")
    project = get_project(db, evidence.project_id)
    require_manager(db, project, user)
    evidence.verified = True
    evidence.verified_by_id = user.id
    record_event(db, project.id, user.id, "evidence.verified", f"Evidence '{evidence.title}' verified")
    db.commit()
    db.refresh(evidence)
    return evidence


@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(
    unread_only: bool = False,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Notification).where(Notification.recipient_id == user.id)
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    return db.scalars(stmt.order_by(Notification.created_at.desc()).limit(100)).all()


@router.post("/notifications/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notification = db.get(Notification, notification_id)
    if notification is None or notification.recipient_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    if not notification.is_read:
        notification.is_read = True
        notification.read_at = utcnow()
        db.commit()
        db.refresh(notification)
    return notification


@router.post("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_notifications_read(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(
        update(Notification)
        .where(Notification.recipient_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True, read_at=utcnow())
    )
    db.commit()
