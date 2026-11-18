import os
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import JSON, Boolean, ForeignKey, Index, Integer, String, Text, UniqueConstraint, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")
MODE = os.getenv("APP_MODE", "demo")
if MODE not in {"demo", "live"}:
    raise RuntimeError("APP_MODE must be demo or live")
DATA = Path(os.getenv("DATA_DIR", ROOT / "data"))
DATA.mkdir(parents=True, exist_ok=True)
DB = DATA / f"{MODE}.sqlite3"
engine = create_engine("sqlite:///" + DB.as_posix())
Session = sessionmaker(engine, expire_on_commit=False)

@event.listens_for(engine, "connect")
def configure(connection, _):
    connection.execute("PRAGMA foreign_keys=ON")
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute("PRAGMA busy_timeout=10000")

def now():
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")

class Base(DeclarativeBase):
    id: Mapped[int] = mapped_column(primary_key=True)

class Connection(Base):
    __tablename__ = "google_connections"
    token: Mapped[str] = mapped_column(Text)
    scope: Mapped[str] = mapped_column(Text)
    expires: Mapped[str] = mapped_column(String)
    error: Mapped[str | None]

class Property(Base):
    __tablename__ = "properties"
    name: Mapped[str] = mapped_column(unique=True)
    permission: Mapped[str]
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    synced: Mapped[str | None]

class Page(Base):
    __tablename__ = "pages"
    __table_args__ = (UniqueConstraint("property_id", "url"), Index("ix_pages_property_status", "property_id", "status"))
    property_id: Mapped[int] = mapped_column(ForeignKey("properties.id"))
    url: Mapped[str]
    kind: Mapped[str] = mapped_column(default="Unknown")
    source: Mapped[str | None]
    modified: Mapped[str | None]
    status: Mapped[str] = mapped_column(default="Uninspected")
    inspected: Mapped[str | None]
    error: Mapped[str | None]
    result: Mapped[dict | None] = mapped_column(JSON)

class Sitemap(Base):
    __tablename__ = "sitemaps"
    __table_args__ = (UniqueConstraint("property_id", "url"),)
    property_id: Mapped[int] = mapped_column(ForeignKey("properties.id"))
    url: Mapped[str]
    info: Mapped[dict] = mapped_column(JSON, default=dict)
    error: Mapped[str | None]
    fetched: Mapped[str | None]

class Inspection(Base):
    __tablename__ = "inspections"
    page_id: Mapped[int] = mapped_column(ForeignKey("pages.id"), index=True)
    stamp: Mapped[str] = mapped_column(index=True)
    previous: Mapped[str]
    status: Mapped[str]
    error: Mapped[str | None]
    result: Mapped[dict | None] = mapped_column(JSON)

class Job(Base):
    __tablename__ = "jobs"
    property_id: Mapped[int] = mapped_column(ForeignKey("properties.id"), index=True)
    created: Mapped[str]
    state: Mapped[str] = mapped_column(index=True)
    kind: Mapped[str] = mapped_column(default="inspect")
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    message: Mapped[str | None]

class Item(Base):
    __tablename__ = "job_items"
    __table_args__ = (UniqueConstraint("job_id", "page_id"), Index("ix_items_due", "job_id", "state", "due"))
    job_id: Mapped[int] = mapped_column(ForeignKey("jobs.id"))
    page_id: Mapped[int] = mapped_column(ForeignKey("pages.id"))
    state: Mapped[str] = mapped_column(default="pending")
    attempts: Mapped[int] = mapped_column(default=0)
    due: Mapped[str] = mapped_column(default=now)
    error: Mapped[str | None]

class Attempt(Base):
    __tablename__ = "quota_attempts"
    __table_args__ = (Index("ix_attempt_property_time", "property_id", "stamp"),)
    property_id: Mapped[int] = mapped_column(ForeignKey("properties.id"))
    stamp: Mapped[str] = mapped_column(index=True)

class Review(Base):
    __tablename__ = "reviews"
    page_id: Mapped[int] = mapped_column(ForeignKey("pages.id"), unique=True)
    reason: Mapped[str]
    notes: Mapped[str] = mapped_column(default="")
    requested: Mapped[str | None]

class Setting(Base):
    __tablename__ = "settings"
    key: Mapped[str] = mapped_column(unique=True)
    value: Mapped[dict] = mapped_column(JSON)

def as_dict(row):
    return {column.key: getattr(row, column.key) for column in row.__table__.columns}

def setting(db, key, default=None):
    from sqlalchemy import select
    row = db.scalar(select(Setting).where(Setting.key == key))
    return row.value if row else default

def save_setting(db, key, value):
    from sqlalchemy import select
    row = db.scalar(select(Setting).where(Setting.key == key))
    if row:
        row.value = value
    else:
        db.add(Setting(key=key, value=value))

