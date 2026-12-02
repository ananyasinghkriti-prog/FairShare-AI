from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ChainedLens"
    app_env: str = "development"
    app_debug: bool = True
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    frontend_origin: str = "http://localhost:5173"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    database_url: str = "sqlite+pysqlite:///./chainedlens.db"
    secret_key: str = "dev-only-change-me"
    webhook_secret: str = ""

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""

    # Current Supabase key model: sb_publishable_* (public) and sb_secret_* (server only).
    # The legacy anon/service-role names above are kept for compatibility.
    supabase_publishable_key: str = ""
    supabase_secret_key: str = ""
    # Asymmetric JWT signing (ES256/RS256). Defaults to the project's JWKS endpoint.
    supabase_jwks_url: str = ""

    github_client_id: str = ""
    github_client_secret: str = ""
    github_oauth_redirect_uri: str = "http://localhost:8000/api/v1/github/oauth/callback"
    github_webhook_secret: str = ""

    reports_dir: str = "./generated_reports"

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    @property
    def sqlalchemy_url(self) -> str:
        """Connection string with a SQLAlchemy-compatible driver prefix.

        Supabase hands out libpq-style strings (postgres:// or postgresql://).
        SQLAlchemy needs the driver spelled out, otherwise it assumes psycopg2.
        """
        for prefix in ("postgres://", "postgresql://"):
            if self.database_url.startswith(prefix):
                return "postgresql+psycopg://" + self.database_url[len(prefix):]
        return self.database_url

    @property
    def is_postgres(self) -> bool:
        return self.sqlalchemy_url.startswith("postgresql")

    @property
    def supabase_public_key(self) -> str:
        """Key safe to expose to browsers (publishable key, or the legacy anon key)."""
        return self.supabase_publishable_key or self.supabase_anon_key

    @property
    def supabase_server_key(self) -> str:
        """Secret key. Server side only (secret key, or the legacy service-role key)."""
        return self.supabase_secret_key or self.supabase_service_role_key

    @property
    def jwks_url(self) -> str:
        if self.supabase_jwks_url:
            return self.supabase_jwks_url
        if self.supabase_url:
            return f"{self.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        return ""

    @property
    def supabase_configured(self) -> bool:
        # A shared HS256 secret or an asymmetric JWKS endpoint is required to verify sessions.
        return bool(self.supabase_url and (self.supabase_jwt_secret or self.jwks_url))

    @property
    def github_configured(self) -> bool:
        return bool(self.github_client_id and self.github_client_secret)


@lru_cache
def get_settings() -> Settings:
    return Settings()
