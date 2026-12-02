import os
import sys
from pathlib import Path

import pytest
from jose import jwt

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("SUPABASE_JWT_SECRET", "test-secret")
os.environ.setdefault("REPORTS_DIR", "./.test_reports")

TEST_SECRET = os.environ["SUPABASE_JWT_SECRET"]


@pytest.fixture(autouse=True)
def _reset_database():
    from app import models  # noqa: F401  (registers metadata)
    from app.core.database import Base, engine

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def make_token():
    def _make(sub: str, email: str | None = None, full_name: str | None = None, role: str = "student") -> str:
        payload = {
            "sub": sub,
            "email": email or f"{sub}@example.edu",
            "aud": "authenticated",
            "user_metadata": {"full_name": full_name or sub.title(), "requested_role": role},
        }
        return jwt.encode(payload, TEST_SECRET, algorithm="HS256")

    return _make


@pytest.fixture
def auth_headers(make_token):
    def _headers(sub: str, **kwargs) -> dict:
        return {"Authorization": f"Bearer {make_token(sub, **kwargs)}"}

    return _headers


@pytest.fixture
def db_session():
    from app.core.database import SessionLocal

    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def set_role():
    """Directly assigns a profile role, e.g. to create an administrator for tests."""

    def _set(profile_id: str, role: str) -> None:
        from app.core.database import SessionLocal
        from app.models.enums import UserRole
        from app.models.profile import Profile

        session = SessionLocal()
        try:
            profile = session.get(Profile, profile_id)
            assert profile is not None, f"profile {profile_id} must exist before assigning a role"
            profile.role = UserRole(role)
            session.commit()
        finally:
            session.close()

    return _set
