import threading
import time
from datetime import datetime, timezone

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwk, jwt
from jose.exceptions import JWKError, JWTError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.enums import UserRole
from app.models.profile import Profile

bearer = HTTPBearer(auto_error=False)

# Roles a user may request for themselves. Faculty is granted by an administrator,
# and administrator is never self-assigned.
SELF_ASSIGNABLE_ROLES = {"student"}

# Supabase signs access tokens with either the legacy shared secret (HS256) or an
# asymmetric key pair (ES256/RS256) published at the project's JWKS endpoint.
_JWKS_TTL_SECONDS = 3600
_jwks_cache: dict[str, object] = {"keys": None, "fetched_at": 0.0}
_jwks_lock = threading.Lock()


def _load_jwks() -> dict:
    settings = get_settings()
    url = settings.jwks_url
    if not url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured. Set SUPABASE_URL.",
        )
    now = time.time()
    with _jwks_lock:
        cached = _jwks_cache.get("keys")
        if cached is not None and now - float(_jwks_cache["fetched_at"]) < _JWKS_TTL_SECONDS:
            return cached  # type: ignore[return-value]
        try:
            response = httpx.get(url, timeout=5.0)
            response.raise_for_status()
            document = response.json()
        except httpx.HTTPError as exc:
            if cached is not None:
                return cached  # type: ignore[return-value]
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Could not reach the authentication key set.",
            ) from exc
        _jwks_cache["keys"] = document
        _jwks_cache["fetched_at"] = now
        return document


def _asymmetric_key(token: str, algorithm: str) -> object:
    header = jwt.get_unverified_header(token)
    kid = header.get("kid")
    jwks = _load_jwks()
    for key in jwks.get("keys", []):
        if kid is None or key.get("kid") == kid:
            try:
                return jwk.construct(key, algorithm=algorithm)
            except JWKError as exc:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Unsupported signing key.",
                ) from exc
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Signing key for this session token was not found.",
    )


def decode_access_token(token: str) -> dict:
    settings = get_settings()
    try:
        algorithm = jwt.get_unverified_header(token).get("alg", "")
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed session token.",
        ) from exc

    if algorithm == "HS256":
        if not settings.supabase_jwt_secret:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Authentication is not configured for this token type. Set SUPABASE_JWT_SECRET or SUPABASE_URL.",
            )
        try:
            return jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
        except JWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired session token.",
            ) from exc

    if not algorithm:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session token has no algorithm.")

    signing_key = _asymmetric_key(token, algorithm)
    try:
        return jwt.decode(token, signing_key, algorithms=[algorithm], audience="authenticated")
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        ) from exc


def _provision_from_claims(db: Session, payload: dict) -> Profile:
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token missing subject.")

    email = payload.get("email")
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token missing email claim.")

    metadata = payload.get("user_metadata") or {}
    full_name = str(metadata.get("full_name") or email.split("@")[0]).strip()[:200] or "Unnamed user"
    requested = str(metadata.get("requested_role") or "student").lower()
    role = UserRole(requested) if requested in SELF_ASSIGNABLE_ROLES else UserRole.STUDENT
    avatar_url = metadata.get("avatar_url")

    profile = Profile(
        id=user_id,
        email=email,
        full_name=full_name,
        role=role,
        avatar_url=avatar_url if isinstance(avatar_url, str) else None,
    )
    db.add(profile)
    try:
        db.commit()
    except IntegrityError:
        # A concurrent request already created the profile; fall back to the stored row.
        db.rollback()
        existing = db.get(Profile, user_id)
        if existing is None:
            raise
        return existing
    db.refresh(profile)
    return profile


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> Profile:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated.")
    payload = decode_access_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token missing subject.")

    profile = db.get(Profile, user_id)
    if profile is None:
        profile = _provision_from_claims(db, payload)

    if not profile.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    profile.last_seen_at = datetime.now(timezone.utc)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def require_roles(*roles: UserRole):
    def checker(user: Profile = Depends(get_current_user)) -> Profile:
        if user.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions.")
        return user

    return checker
