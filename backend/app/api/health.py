from fastapi import APIRouter, Depends
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app import __version__
from app.core.config import get_settings
from app.core.database import engine, get_db, init_db
from app.schemas.common import HealthResponse, IntegrationStatus

router = APIRouter(tags=["system"])


@router.get("/health", response_model=HealthResponse)
def health(_: Session = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    init_db()
    inspector = inspect(engine)
    tables = sorted(inspector.get_table_names())
    dialect = engine.dialect.name
    return HealthResponse(
        status="ok",
        app=f"{settings.app_name} {__version__}",
        environment=settings.app_env,
        database=dialect,
        supabase_configured=settings.supabase_configured,
        github_configured=settings.github_configured,
        tables=tables,
    )


@router.get("/integrations", response_model=list[IntegrationStatus])
def integrations() -> list[IntegrationStatus]:
    settings = get_settings()
    return [
        IntegrationStatus(
            name="supabase",
            configured=settings.supabase_configured,
            message=(
                "Ready for JWT verification."
                if settings.supabase_configured
                else "Set SUPABASE_URL (and SUPABASE_JWT_SECRET for HS256 tokens). Auth routes will refuse traffic until then."
            ),
        ),
        IntegrationStatus(
            name="github",
            configured=settings.github_configured,
            message=(
                "OAuth client configured. No fake repository data is served."
                if settings.github_configured
                else "Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or connect a personal access token. No fake repository data is served."
            ),
        ),
    ]
