"""Task management with history, comments and verified completion."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.enums import TaskStatus
from app.models.profile import Profile
from app.models.task import Task, TaskComment, TaskHistory
from app.schemas.refs import ProfileOut
from app.schemas.tasks import (
    TaskCommentCreate,
    TaskCommentOut,
    TaskCreate,
    TaskHistoryOut,
    TaskOut,
    TaskUpdate,
)
from app.services.access import (
    get_project,
    notify,
    record_event,
    require_contributor,
    require_manager,
    require_view,
    utcnow,
)

router = APIRouter(tags=["tasks"])


def _profile_out(db: Session, profile_id: str | None) -> ProfileOut | None:
    if not profile_id:
        return None
    profile = db.get(Profile, profile_id)
    return ProfileOut.model_validate(profile) if profile is not None else None


def _task_out(db: Session, task: Task) -> TaskOut:
    item = TaskOut.model_validate(task)
    item.assignee = _profile_out(db, task.assignee_id)
    item.comment_count = db.scalar(
        select(func.count()).select_from(TaskComment).where(TaskComment.task_id == task.id)
    ) or 0
    return item


def _comment_out(db: Session, comment: TaskComment) -> TaskCommentOut:
    item = TaskCommentOut.model_validate(comment)
    item.author = _profile_out(db, comment.author_id)
    return item


@router.get("/projects/{project_id}/tasks", response_model=list[TaskOut])
def list_tasks(
    project_id: str,
    status_filter: Annotated[TaskStatus | None, Query(alias="status")] = None,
    assignee_id: str | None = None,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_view(db, project, user)
    stmt = select(Task).where(Task.project_id == project_id)
    if status_filter is not None:
        stmt = stmt.where(Task.status == status_filter)
    if assignee_id is not None:
        stmt = stmt.where(Task.assignee_id == assignee_id)
    tasks = db.scalars(stmt.order_by(Task.created_at.desc())).all()
    return [_task_out(db, task) for task in tasks]


@router.post("/projects/{project_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    project_id: str,
    payload: TaskCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = get_project(db, project_id)
    require_contributor(db, project, user)
    if payload.assignee_id and db.get(Profile, payload.assignee_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignee not found.")
    task = Task(project_id=project_id, created_by_id=user.id, **payload.model_dump())
    if task.status == TaskStatus.COMPLETED:
        task.completed_at = utcnow()
    db.add(task)
    db.flush()
    record_event(db, project.id, user.id, "task.created", f"Task '{task.title}' created", {"task_id": task.id})
    if task.assignee_id and task.assignee_id != user.id:
        notify(
            db,
            task.assignee_id,
            "task.assigned",
            "New task assigned",
            f"You were assigned '{task.title}' in {project.name}.",
            project_id=project.id,
            link=f"/projects/{project.id}/tasks",
        )
    db.commit()
    db.refresh(task)
    return _task_out(db, task)


@router.get("/tasks/{task_id}", response_model=TaskOut)
def get_task(task_id: str, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_view(db, project, user)
    return _task_out(db, task)


@router.get("/tasks/{task_id}/history", response_model=list[TaskHistoryOut])
def task_history(task_id: str, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_view(db, project, user)
    return db.scalars(
        select(TaskHistory).where(TaskHistory.task_id == task_id).order_by(TaskHistory.created_at.desc())
    ).all()


@router.patch("/tasks/{task_id}", response_model=TaskOut)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_contributor(db, project, user)

    data = payload.model_dump(exclude_unset=True)

    if "assignee_id" in data:
        new_assignee = data["assignee_id"]
        if new_assignee and db.get(Profile, new_assignee) is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignee not found.")
        if new_assignee and new_assignee != task.assignee_id:
            notify(
                db,
                new_assignee,
                "task.assigned",
                "Task assigned to you",
                f"You were assigned '{task.title}' in {project.name}.",
                project_id=project.id,
                link=f"/projects/{project.id}/tasks",
            )
        task.assignee_id = new_assignee

    if "status" in data:
        new_status: TaskStatus = data.pop("status")
        if new_status != task.status:
            db.add(
                TaskHistory(
                    task_id=task.id,
                    actor_id=user.id,
                    from_status=task.status.value,
                    to_status=new_status.value,
                )
            )
            record_event(
                db,
                project.id,
                user.id,
                "task.status_changed",
                f"'{task.title}' moved to {new_status.value}",
                {"task_id": task.id, "to": new_status.value},
            )
            if task.assignee_id and task.assignee_id != user.id:
                notify(
                    db,
                    task.assignee_id,
                    "task.status_changed",
                    "Task status changed",
                    f"'{task.title}' is now {new_status.value.replace('_', ' ')}.",
                    project_id=project.id,
                    link=f"/projects/{project.id}/tasks",
                )
            task.status = new_status
            if new_status == TaskStatus.COMPLETED:
                task.completed_at = utcnow()
            elif task.completed_at is not None:
                task.completed_at = None
                task.verified_at = None
                task.verified_by_id = None

    for key, value in data.items():
        setattr(task, key, value)

    db.commit()
    db.refresh(task)
    return _task_out(db, task)


@router.post("/tasks/{task_id}/verify", response_model=TaskOut)
def verify_task(task_id: str, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_manager(db, project, user)
    if task.status != TaskStatus.COMPLETED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only completed tasks can be verified.")
    task.verified_at = utcnow()
    task.verified_by_id = user.id
    record_event(db, project.id, user.id, "task.verified", f"'{task.title}' verified", {"task_id": task.id})
    if task.assignee_id and task.assignee_id != user.id:
        notify(
            db,
            task.assignee_id,
            "task.verified",
            "Task verified",
            f"'{task.title}' was verified in {project.name}.",
            project_id=project.id,
            link=f"/projects/{project.id}/tasks",
        )
    db.commit()
    db.refresh(task)
    return _task_out(db, task)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: str, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_manager(db, project, user)
    record_event(db, project.id, user.id, "task.deleted", f"Task '{task.title}' deleted")
    db.delete(task)
    db.commit()


@router.get("/tasks/{task_id}/comments", response_model=list[TaskCommentOut])
def list_comments(task_id: str, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_view(db, project, user)
    comments = db.scalars(
        select(TaskComment).where(TaskComment.task_id == task_id).order_by(TaskComment.created_at)
    ).all()
    return [_comment_out(db, comment) for comment in comments]


@router.post("/tasks/{task_id}/comments", response_model=TaskCommentOut, status_code=status.HTTP_201_CREATED)
def add_comment(
    task_id: str,
    payload: TaskCommentCreate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    project = get_project(db, task.project_id)
    require_contributor(db, project, user)
    comment = TaskComment(task_id=task_id, author_id=user.id, body=payload.body.strip())
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return _comment_out(db, comment)
