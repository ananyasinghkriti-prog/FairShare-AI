from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.profile import Profile
from app.services.access import get_project, require_contributor, require_manager, require_view
from app.services.github_sync import (
    GitHubAPIError,
    connect_repository,
    connect_with_token,
    disconnect_account,
    finish_oauth,
    get_account,
    github_request,
    list_commits,
    list_repositories,
    oauth_authorize_url,
    profile_id_from_state,
    project_repository,
    repository_view,
    sync_project,
    _account_view,
)

router = APIRouter(prefix="/github", tags=["github"])


class TokenConnectRequest(BaseModel):
    access_token: str = Field(min_length=20, max_length=500)


class RepositoryConnectRequest(BaseModel):
    full_name: str = Field(min_length=3, max_length=200)


def _raise(exc: GitHubAPIError) -> None:
    raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc


def _integrations_redirect(**params: str) -> RedirectResponse:
    origin = get_settings().frontend_origin.rstrip("/")
    return RedirectResponse(f"{origin}/app/integrations?{urlencode(params)}", status_code=302)


@router.get("/status")
def github_status() -> dict:
    settings = get_settings()
    return {
        "configured": settings.github_configured,
        "oauth_ready": settings.github_configured,
        "token_connect_available": True,
        "message": (
            "Connect a repository from a project after signing in."
            if settings.github_configured
            else "GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or connect a personal access token. No fake repository data is served."
        ),
    }


@router.get("/account")
def github_account(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    account = get_account(db, user.id)
    if account is None:
        return {"connected": False, "login": None}
    return _account_view(account)


@router.post("/token")
def github_token(
    body: TokenConnectRequest,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        return connect_with_token(db, user, body.access_token)
    except GitHubAPIError as exc:
        _raise(exc)


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
def github_disconnect(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    disconnect_account(db, user.id)


@router.get("/oauth/start")
def github_oauth_start(user: Profile = Depends(get_current_user)) -> dict:
    try:
        return {"url": oauth_authorize_url(user.id)}
    except GitHubAPIError as exc:
        _raise(exc)


@router.get("/oauth/callback")
def github_oauth_callback(code: str = "", state: str = "", db: Session = Depends(get_db)) -> RedirectResponse:
    if not code or not state:
        return _integrations_redirect(github="error")
    try:
        profile_id = profile_id_from_state(state)
        profile = db.get(Profile, profile_id)
        if profile is None:
            return _integrations_redirect(github="error")
        finish_oauth(db, profile, code)
    except GitHubAPIError:
        return _integrations_redirect(github="error")
    return _integrations_redirect(github="connected")


@router.get("/repos")
def github_repos(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)) -> list[dict]:
    try:
        return list_repositories(db, user)
    except GitHubAPIError as exc:
        _raise(exc)


@router.get("/projects/{project_id}")
def github_project(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    project = get_project(db, project_id)
    require_view(db, project, user)
    return {"repository": repository_view(project_repository(db, project_id))}


@router.post("/projects/{project_id}")
def github_connect_project(
    project_id: str,
    body: RepositoryConnectRequest,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    project = get_project(db, project_id)
    require_manager(db, project, user)
    try:
        return connect_repository(db, project, user, body.full_name)
    except GitHubAPIError as exc:
        _raise(exc)


@router.post("/sync/{project_id}")
def sync_repository(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    project = get_project(db, project_id)
    require_contributor(db, project, user)
    try:
        return sync_project(db, project, user)
    except GitHubAPIError as exc:
        _raise(exc)


@router.get("/projects/{project_id}/commits")
def github_commits(
    project_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    project = get_project(db, project_id)
    require_view(db, project, user)
    return list_commits(db, project_id)


# Imported so tests can patch the same symbol the service uses.
_ = github_request
