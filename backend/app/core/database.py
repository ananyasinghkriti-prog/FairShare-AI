from collections.abc import Generator

from sqlalchemy import Uuid, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


settings = get_settings()
connect_args = {"check_same_thread": False} if settings.is_sqlite else {}
engine_kwargs: dict = {"future": True, "echo": False, "connect_args": connect_args}
if settings.is_sqlite and ":memory:" in settings.database_url:
    engine_kwargs["poolclass"] = StaticPool
else:
    # Managed Postgres (Supabase) closes idle connections behind the pooler.
    engine_kwargs["pool_pre_ping"] = True

engine = create_engine(settings.sqlalchemy_url, **engine_kwargs)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def _use_native_uuid_columns() -> None:
    """Map every primary and foreign key to the native Postgres uuid type.

    The Supabase schema declares uuid columns. SQLAlchemy infers String for
    Mapped[str] keys, which sends text parameters that Postgres refuses to
    assign or compare against uuid columns. SQLite keeps its CHAR(36) keys.
    """
    for table in Base.metadata.tables.values():
        for column in table.columns:
            if column.primary_key or column.foreign_keys:
                column.type = Uuid(as_uuid=False)


def init_db() -> None:
    from app import models  # noqa: F401

    if settings.is_sqlite:
        Base.metadata.create_all(bind=engine)
        return

    # A managed database is owned by the versioned SQL files in
    # supabase/migrations. Never auto-create schema against it.
    _use_native_uuid_columns()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
