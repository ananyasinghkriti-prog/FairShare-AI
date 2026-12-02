"""GitHub account connection and repository sync.

Tokens are encrypted before they are stored and are never included in API responses.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode

import httpx
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.github import GitHubAccount, GitHubCommit, GitHubIdentityMap, GitHubPullRequest, GitHubRepository
from app.models.profile import Profile
from app.models.project import Project, ProjectMember
from app.services.access import record_event, utcnow
from app.services.contributions import compute_project_contributions
from app.services.secrets import decrypt_secret, encrypt_secret

API_ROOT = "https://api.github.com"
OAUTH_AUTHORIZE = "https://github.com/login/oauth/authorize"
OAUTH_TOKEN = "https://github.com/login/oauth/access_token"
COMMIT_DETAIL_LIMIT = 20


class GitHubAPIError(Exception):
    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


def github_request(token: str, method: str, path: str, *, params: dict | None = None) -> Any:
    """Call the GitHub REST API. Tests replace this function."""
    response = httpx.request(
        method,
        f"{API_ROOT}{path}",
        params=params,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "ChainedLens",
        },
        timeout=20.0,
    )
    if response.status_code == 401:
        raise GitHubAPIError(401, "GitHub rejected the access token. Reconnect the account.")
    if response.status_code == 403:
        raise GitHubAPIError(403, "GitHub refused this request. Check the token scope or rate limit.")
    if response.status_code == 404:
        raise GitHubAPIError(404, "GitHub could not find that repository for this account.")
    if response.status_code >= 400:
        raise GitHubAPIError(502, "GitHub returned an unexpected error.")
    if response.status_code == 204 or not response.content:
        return None
    payload = response.json()
    scopes = response.headers.get("x-oauth-scopes")
    if isinstance(payload, dict) and scopes:
        payload = {**payload, "_oauth_scopes": scopes}
    return payload


def _parse_time(value: str | None) -> datetime | None:
    if not value:
        return None
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed


def _account_view(account: GitHubAccount) -> dict:
    return {
        "connected": True,
        "login": account.login,
        "github_user_id": account.github_user_id,
        "scopes": account.scopes,
        "connected_at": account.created_at,
        "last_validated_at": account.last_validated_at,
    }


def get_account(db: Session, profile_id: str) -> GitHubAccount | None:
    return db.scalar(select(GitHubAccount).where(GitHubAccount.profile_id == profile_id))


def save_account(db: Session, profile: Profile, token: str, user: dict, scopes: str | None) -> GitHubAccount:
    login = str(user.get("login") or "").strip()
    github_user_id = user.get("id")
    if not login or not isinstance(github_user_id, int):
        raise GitHubAPIError(502, "GitHub did not return an account identity.")

    account = get_account(db, profile.id)
    if account is None:
        account = GitHubAccount(
            profile_id=profile.id,
            github_user_id=github_user_id,
            login=login,
            encrypted_access_token=encrypt_secret(token),
        )
        db.add(account)
    else:
        account.github_user_id = github_user_id
        account.login = login
        account.encrypted_access_token = encrypt_secret(token)
    account.scopes = (scopes or user.get("_oauth_scopes") or None)
    if isinstance(account.scopes, str):
        account.scopes = account.scopes[:400]
    account.last_validated_at = utcnow()
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise GitHubAPIError(409, "This GitHub account is already connected to another ChainedLens user.") from exc
    db.refresh(account)
    return account


def connect_with_token(db: Session, profile: Profile, token: str) -> dict:
    cleaned = token.strip()
    if len(cleaned) < 20 or any(char.isspace() for char in cleaned):
        raise GitHubAPIError(400, "That does not look like a GitHub access token.")
    user = github_request(cleaned, "GET", "/user")
    if not isinstance(user, dict):
        raise GitHubAPIError(502, "GitHub did not return an account identity.")
    account = save_account(db, profile, cleaned, user, user.get("_oauth_scopes"))
    return _account_view(account)


def disconnect_account(db: Session, profile_id: str) -> None:
    account = get_account(db, profile_id)
    if account is None:
        return
    db.delete(account)
    db.commit()


def oauth_authorize_url(profile_id: str) -> str:
    settings = get_settings()
    if not settings.github_configured:
        raise GitHubAPIError(
            503,
            "GitHub OAuth is not configured. Connect with a personal access token instead.",
        )
    state = jwt.encode(
        {
            "sub": profile_id,
            "purpose": "github-oauth",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        },
        settings.secret_key,
        algorithm="HS256",
    )
    query = urlencode(
        {
            "client_id": settings.github_client_id,
            "redirect_uri": settings.github_oauth_redirect_uri,
            "scope": "repo read:user",
            "state": state,
        }
    )
    return f"{OAUTH_AUTHORIZE}?{query}"


def profile_id_from_state(state: str) -> str:
    settings = get_settings()
    try:
        payload = jwt.decode(state, settings.secret_key, algorithms=["HS256"])
    except JWTError as exc:
        raise GitHubAPIError(400, "GitHub sign-in state was invalid or expired.") from exc
    if payload.get("purpose") != "github-oauth" or not payload.get("sub"):
        raise GitHubAPIError(400, "GitHub sign-in state was invalid or expired.")
    return str(payload["sub"])


def exchange_oauth_code(code: str) -> tuple[str, str | None]:
    settings = get_settings()
    if not settings.github_configured:
        raise GitHubAPIError(503, "GitHub OAuth is not configured.")
    response = httpx.post(
        OAUTH_TOKEN,
        data={
            "client_id": settings.github_client_id,
            "client_secret": settings.github_client_secret,
            "code": code,
            "redirect_uri": settings.github_oauth_redirect_uri,
        },
        headers={"Accept": "application/json"},
        timeout=20.0,
    )
    if response.status_code >= 400:
        raise GitHubAPIError(502, "GitHub did not accept the authorization code.")
    body = response.json()
    token = body.get("access_token")
    if not token:
        raise GitHubAPIError(400, "GitHub did not return an access token. Try connecting again.")
    scope = body.get("scope")
    return str(token), str(scope) if scope else None


def finish_oauth(db: Session, profile: Profile, code: str) -> dict:
    token, scopes = exchange_oauth_code(code)
    user = github_request(token, "GET", "/user")
    if not isinstance(user, dict):
        raise GitHubAPIError(502, "GitHub did not return an account identity.")
    account = save_account(db, profile, token, user, scopes or user.get("_oauth_scopes"))
    return _account_view(account)


def _token_for(db: Session, profile_id: str) -> str:
    account = get_account(db, profile_id)
    if account is None:
        raise GitHubAPIError(409, "Connect a GitHub account before loading repositories.")
    try:
        return decrypt_secret(account.encrypted_access_token)
    except ValueError as exc:
        raise GitHubAPIError(409, str(exc)) from exc


def list_repositories(db: Session, profile: Profile) -> list[dict]:
    token = _token_for(db, profile.id)
    payload = github_request(
        token,
        "GET",
        "/user/repos",
        params={"per_page": 100, "sort": "updated", "affiliation": "owner,collaborator,organization_member"},
    )
    if not isinstance(payload, list):
        raise GitHubAPIError(502, "GitHub did not return a repository list.")
    repositories = []
    for repo in payload:
        full_name = repo.get("full_name")
        if not full_name:
            continue
        repositories.append(
            {
                "github_repo_id": repo.get("id"),
                "full_name": full_name,
                "html_url": repo.get("html_url"),
                "private": bool(repo.get("private")),
                "default_branch": repo.get("default_branch"),
            }
        )
    return repositories


def project_repository(db: Session, project_id: str) -> GitHubRepository | None:
    return db.scalar(
        select(GitHubRepository)
        .where(GitHubRepository.project_id == project_id)
        .order_by(GitHubRepository.updated_at.desc())
    )


def repository_view(repo: GitHubRepository | None) -> dict | None:
    if repo is None:
        return None
    return {
        "id": repo.id,
        "project_id": repo.project_id,
        "full_name": repo.full_name,
        "html_url": repo.html_url,
        "default_branch": repo.default_branch,
        "is_private": repo.is_private,
        "last_synced_at": repo.last_synced_at,
        "last_sync_status": repo.last_sync_status,
        "last_sync_error": repo.last_sync_error,
    }


def connect_repository(db: Session, project: Project, profile: Profile, full_name: str) -> dict:
    cleaned = full_name.strip()
    if cleaned.count("/") != 1:
        raise GitHubAPIError(400, "Choose a repository in owner/name form.")
    token = _token_for(db, profile.id)
    remote = github_request(token, "GET", f"/repos/{cleaned}")
    if not isinstance(remote, dict) or not remote.get("id"):
        raise GitHubAPIError(502, "GitHub did not return that repository.")

    repo = project_repository(db, project.id)
    if repo is None:
        repo = GitHubRepository(
            project_id=project.id,
            connected_by_id=profile.id,
            github_repo_id=int(remote["id"]),
            full_name=remote["full_name"],
            html_url=remote.get("html_url") or f"https://github.com/{cleaned}",
        )
        db.add(repo)
    else:
        repo.connected_by_id = profile.id
        repo.github_repo_id = int(remote["id"])
        repo.full_name = remote["full_name"]
        repo.html_url = remote.get("html_url") or repo.html_url
    repo.default_branch = remote.get("default_branch")
    repo.is_private = bool(remote.get("private"))
    repo.last_sync_status = repo.last_sync_status or "never"
    project.github_repo_url = repo.html_url
    record_event(db, project.id, profile.id, "github.connected", f"Connected {repo.full_name}")
    db.commit()
    db.refresh(repo)
    return repository_view(repo) or {}


def _member_maps(db: Session, project_id: str) -> tuple[dict[str, str], dict[str, str]]:
    members = db.scalars(
        select(ProjectMember).where(ProjectMember.project_id == project_id, ProjectMember.is_active.is_(True))
    ).all()
    profile_ids = [member.profile_id for member in members]
    if not profile_ids:
        return {}, {}
    accounts = db.scalars(select(GitHubAccount).where(GitHubAccount.profile_id.in_(profile_ids))).all()
    profiles = db.scalars(select(Profile).where(Profile.id.in_(profile_ids))).all()
    by_login = {account.login.lower(): account.profile_id for account in accounts}
    by_email = {profile.email.lower(): profile.id for profile in profiles if profile.email}
    return by_login, by_email


def _remember_identity(
    db: Session,
    project_id: str,
    profile_id: str | None,
    login: str | None,
    email: str | None,
    name: str | None,
    verified: bool,
) -> None:
    if not login and not email:
        return
    existing = db.scalar(
        select(GitHubIdentityMap).where(
            GitHubIdentityMap.project_id == project_id,
            GitHubIdentityMap.github_login == login,
            GitHubIdentityMap.commit_email == email,
        )
    )
    if existing is None:
        db.add(
            GitHubIdentityMap(
                project_id=project_id,
                profile_id=profile_id,
                github_login=login,
                commit_email=email,
                commit_name=name,
                verified=verified,
                confidence="verified" if verified else "estimated",
            )
        )
        return
    if profile_id and not existing.profile_id:
        existing.profile_id = profile_id
    if verified:
        existing.verified = True
        existing.confidence = "verified"


def _map_author(by_login: dict[str, str], by_email: dict[str, str], login: str | None, email: str | None) -> tuple[str | None, bool]:
    if login and login.lower() in by_login:
        return by_login[login.lower()], True
    if email and email.lower() in by_email:
        return by_email[email.lower()], False
    return None, False


def _upsert_commit(db: Session, repo: GitHubRepository, item: dict, stats: dict | None, profile_id: str | None) -> None:
    sha = str(item.get("sha") or "")
    if len(sha) < 7:
        return
    commit = item.get("commit") or {}
    author = commit.get("author") or {}
    login = (item.get("author") or {}).get("login")
    message = str(commit.get("message") or "").strip() or "(no message)"
    committed_at = _parse_time(author.get("date"))
    if committed_at is None:
        return
    files = (stats or {}).get("files") or []
    stat_block = (stats or {}).get("stats") or {}
    row = db.scalar(
        select(GitHubCommit).where(GitHubCommit.repository_id == repo.id, GitHubCommit.sha == sha)
    )
    if row is None:
        row = GitHubCommit(
            repository_id=repo.id,
            project_id=repo.project_id,
            sha=sha,
            message=message[:8000],
            committed_at=committed_at,
        )
        db.add(row)
    row.message = message[:8000]
    row.author_login = login
    row.author_name = author.get("name")
    row.author_email = author.get("email")
    row.committed_at = committed_at
    row.additions = int(stat_block.get("additions") or 0)
    row.deletions = int(stat_block.get("deletions") or 0)
    row.files_changed = len(files) if isinstance(files, list) else 0
    row.is_merge = len(item.get("parents") or []) > 1 or message.startswith("Merge ")
    row.html_url = item.get("html_url")
    row.mapped_profile_id = profile_id


def _upsert_pull(db: Session, repo: GitHubRepository, item: dict, profile_id: str | None) -> None:
    number = item.get("number")
    if not isinstance(number, int):
        return
    row = db.scalar(
        select(GitHubPullRequest).where(
            GitHubPullRequest.repository_id == repo.id,
            GitHubPullRequest.number == number,
        )
    )
    if row is None:
        row = GitHubPullRequest(
            repository_id=repo.id,
            project_id=repo.project_id,
            number=number,
            title=str(item.get("title") or "Pull request")[:400],
            state=str(item.get("state") or "open"),
        )
        db.add(row)
    row.title = str(item.get("title") or row.title)[:400]
    row.body = item.get("body")
    row.author_login = (item.get("user") or {}).get("login")
    row.state = str(item.get("state") or "open")
    row.merged = item.get("merged_at") is not None
    row.html_url = item.get("html_url")
    row.opened_at = _parse_time(item.get("created_at"))
    row.merged_at = _parse_time(item.get("merged_at"))
    row.closed_at = _parse_time(item.get("closed_at"))
    row.mapped_profile_id = profile_id


def sync_project(db: Session, project: Project, actor: Profile) -> dict:
    repo = project_repository(db, project.id)
    if repo is None:
        raise GitHubAPIError(409, "Connect a repository before syncing.")
    token_owner = actor.id if get_account(db, actor.id) else repo.connected_by_id
    token = _token_for(db, token_owner)
    full_name = repo.full_name

    try:
        commits = github_request(token, "GET", f"/repos/{full_name}/commits", params={"per_page": 40})
        pulls = github_request(token, "GET", f"/repos/{full_name}/pulls", params={"state": "all", "per_page": 30})
    except GitHubAPIError as exc:
        repo.last_sync_status = "failed"
        repo.last_sync_error = exc.detail[:500]
        db.commit()
        raise

    if not isinstance(commits, list) or not isinstance(pulls, list):
        raise GitHubAPIError(502, "GitHub returned an unexpected repository payload.")

    by_login, by_email = _member_maps(db, project.id)
    mapped_ids: set[str] = set()
    detailed = 0
    for item in commits:
        if not isinstance(item, dict):
            continue
        author = (item.get("commit") or {}).get("author") or {}
        login = (item.get("author") or {}).get("login")
        email = author.get("email")
        profile_id, verified = _map_author(by_login, by_email, login, email)
        if profile_id:
            mapped_ids.add(profile_id)
        stats = None
        sha = item.get("sha")
        if detailed < COMMIT_DETAIL_LIMIT and isinstance(sha, str):
            try:
                stats = github_request(token, "GET", f"/repos/{full_name}/commits/{sha}")
                detailed += 1
            except GitHubAPIError:
                stats = None
        _upsert_commit(db, repo, item, stats if isinstance(stats, dict) else None, profile_id)
        _remember_identity(db, project.id, profile_id, login, email, author.get("name"), verified)

    for item in pulls:
        if not isinstance(item, dict):
            continue
        login = (item.get("user") or {}).get("login")
        profile_id, verified = _map_author(by_login, by_email, login, None)
        if profile_id:
            mapped_ids.add(profile_id)
        _upsert_pull(db, repo, item, profile_id)
        _remember_identity(db, project.id, profile_id, login, None, None, verified)

    repo.last_synced_at = utcnow()
    repo.last_sync_status = "ok"
    repo.last_sync_error = None
    project.github_repo_url = repo.html_url
    record_event(
        db,
        project.id,
        actor.id,
        "github.synced",
        f"Synced {len(commits)} commits from {full_name}",
        {"commits": len(commits), "pull_requests": len(pulls), "mapped_contributors": len(mapped_ids)},
    )
    db.commit()
    try:
        compute_project_contributions(db, project)
    except Exception:
        db.rollback()
    db.refresh(repo)
    return {
        "repository": full_name,
        "commits_upserted": len(commits),
        "pull_requests_upserted": len(pulls),
        "contributors_mapped": len(mapped_ids),
        "last_synced_at": repo.last_synced_at,
        "last_sync_status": repo.last_sync_status,
    }


def list_commits(db: Session, project_id: str) -> list[dict]:
    rows = db.scalars(
        select(GitHubCommit)
        .where(GitHubCommit.project_id == project_id)
        .order_by(GitHubCommit.committed_at.desc())
        .limit(40)
    ).all()
    return [
        {
            "sha": row.sha,
            "message": row.message.split("\n", 1)[0][:180],
            "author_login": row.author_login,
            "author_email": row.author_email,
            "committed_at": row.committed_at,
            "additions": row.additions,
            "deletions": row.deletions,
            "mapped_profile_id": row.mapped_profile_id,
            "html_url": row.html_url,
        }
        for row in rows
    ]
