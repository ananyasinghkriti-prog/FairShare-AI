from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api.admin import router as admin_router
from app.api.analytics import router as analytics_router
from app.api.collab import router as collab_router
from app.api.contributions import router as contributions_router
from app.api.faculty import router as faculty_router
from app.api.github import router as github_router
from app.api.health import router as health_router
from app.api.orgs import router as orgs_router
from app.api.profiles import router as profiles_router
from app.api.projects import router as projects_router
from app.api.reports import router as reports_router
from app.api.tasks import router as tasks_router
from app.core.config import get_settings
from app.core.database import init_db


limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        description="Evidence-based college group-project contribution tracking.",
        lifespan=lifespan,
    )
    application.state.limiter = limiter
    application.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @application.exception_handler(Exception)
    async def unhandled(_: Request, exc: Exception) -> JSONResponse:
        if settings.app_debug and settings.app_env != "production":
            return JSONResponse(status_code=500, content={"detail": str(exc)})
        return JSONResponse(status_code=500, content={"detail": "Internal server error."})

    application.include_router(health_router, prefix="/api/v1")
    application.include_router(analytics_router, prefix="/api/v1")
    application.include_router(github_router, prefix="/api/v1")
    application.include_router(profiles_router, prefix="/api/v1")
    application.include_router(orgs_router, prefix="/api/v1")
    application.include_router(projects_router, prefix="/api/v1")
    application.include_router(tasks_router, prefix="/api/v1")
    application.include_router(collab_router, prefix="/api/v1")
    application.include_router(contributions_router, prefix="/api/v1")
    application.include_router(reports_router, prefix="/api/v1")
    application.include_router(faculty_router, prefix="/api/v1")
    application.include_router(admin_router, prefix="/api/v1")
    return application


app = create_app()
