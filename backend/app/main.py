import csv
import io
import json
import logging
import os
import secrets
import sqlite3
import threading
from contextlib import asynccontextmanager
from typing import Literal
from urllib.parse import quote, urlsplit
from zoneinfo import ZoneInfo

from alembic import command
from alembic.config import Config
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from filelock import FileLock
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import google
from .db import DB, MODE, ROOT, Connection, Inspection, Item, Job, Page, Property, Review, Session, Sitemap, as_dict, now, save_setting, setting
from .demo import seed
from .discovery import belongs, csv_urls, import_pages, normalize, refresh_sitemaps, sitemap_row
from .jobs import enqueue, enqueue_discovery, run

ACCESS_KEY = os.getenv("ACCESS_KEY")
HOST = urlsplit(google.ORIGIN).hostname
if HOST not in {"localhost", "127.0.0.1", "::1"} and (not ACCESS_KEY or not google.ORIGIN.startswith("https://")):
    raise RuntimeError("Remote deployment requires HTTPS APP_ORIGIN and ACCESS_KEY.")
log = logging.getLogger("monitor")

@asynccontextmanager
async def lifespan(_):
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    with FileLock(str(DB) + ".lock", timeout=0):
        command.upgrade(Config(str(ROOT / "backend/alembic.ini")), "head")
        if MODE == "demo":
            with Session() as db:
                seed(db)
        stop = threading.Event()
        worker = threading.Thread(target=run, args=(stop,), daemon=True)
        worker.start()
        log.info(json.dumps({"event": "monitor_started", "mode": MODE}))
        try:
            yield
        finally:
            stop.set()
            worker.join()

app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=[HOST])

@app.middleware("http")
async def protect(request: Request, call_next):
    if ACCESS_KEY:
        import base64
        expected = "Basic " + base64.b64encode(("monitor:" + ACCESS_KEY).encode()).decode()
        if not secrets.compare_digest(request.headers.get("Authorization", "").encode(), expected.encode()):
            return Response(status_code=401, headers={"WWW-Authenticate": 'Basic realm="Indexing Monitor"'})
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        if request.headers.get("origin") != google.ORIGIN or request.headers.get("x-monitor") != "1":
            return JSONResponse({"detail": "Request must originate from the dashboard."}, status_code=403)
    response = await call_next(request)
    response.headers.update({"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
                             "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
                             "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'"})
    return response

@app.exception_handler(google.GoogleError)
async def google_failure(_, exc):
    return JSONResponse({"detail": str(exc)}, status_code=exc.status if 400 <= exc.status < 600 else 502)

def session():
    with Session() as db:
        yield db

def property_row(db, pid):
    row = db.get(Property, pid)
    if not row:
        raise HTTPException(404, "Property not found.")
    return row

def require_active(db, pid):
    row = property_row(db, pid)
    if not row.active or (MODE == "live" and not db.get(Connection, 1)):
        raise HTTPException(403, "Connect an account with access to this property.")
    return row

def page_row(db, uid):
    row = db.get(Page, uid)
    if not row:
        raise HTTPException(404, "URL not found.")
    return row

def serialize_page(page):
    fields = as_dict(page)
    fields.pop("result")
    _, data = google.inspection_data(page.result)
    link = ((page.result or {}).get("inspectionResult") or {}).get("inspectionResultLink")
    fields["inspection_link"] = link if isinstance(link, str) and link.startswith(
        "https://search.google.com/search-console/") else None
    fields.update(coverage=data.get("coverageState"), crawl=data.get("lastCrawlTime"),
                  canonical=("Match" if data.get("googleCanonical") == data.get("userCanonical") else "Different")
                  if data.get("googleCanonical") and data.get("userCanonical") else None)
    return fields

def oauth_ready():
    if MODE != "live" or not google.configured():
        raise HTTPException(409, "Set APP_MODE=live and configure Google credentials and TOKEN_KEY.")

@app.post("/api/oauth/start")
def oauth_start(write: bool = False):
    oauth_ready()
    state, verifier, url = google.authorization(write)
    response = JSONResponse({"url": url})
    response.set_cookie("monitor_oauth", state + "." + verifier, httponly=True, secure=google.ORIGIN.startswith("https://"),
                        samesite="lax", max_age=600, path="/api/oauth/callback")
    return response

@app.get("/api/oauth/callback")
def oauth_callback(request: Request, state: str = "", code: str = "", db=Depends(session)):
    oauth_ready()
    cookie = request.cookies.get("monitor_oauth", "").split(".")
    if len(cookie) != 2 or not state or not secrets.compare_digest(cookie[0].encode(), state.encode()):
        raise HTTPException(400, "Invalid or expired Google authorization state. Start again in Settings.")
    message = "Google connection authorized."
    try:
        if not code:
            raise google.GoogleError("Google consent was cancelled or denied.", 400)
        token = google.exchange(code, cookie[1])
        row = db.get(Connection, 1) or Connection(id=1)
        google.store_token(row, token)
        db.add(row)
        for prop in db.scalars(select(Property)):
            prop.active = False
        db.commit()
        google.sync_properties(db)
        save_setting(db, "api_health", {"checked": now(), "error": None})
        db.commit()
    except google.GoogleError as exc:
        message = str(exc)
    response = RedirectResponse("/?oauth=" + quote(message) + "#settings", 303)
    response.delete_cookie("monitor_oauth", path="/api/oauth/callback")
    return response

@app.post("/api/oauth/disconnect")
def disconnect(db=Depends(session)):
    row = db.get(Connection, 1)
    if row:
        db.delete(row)
    save_setting(db, "api_health", {})
    for prop in db.scalars(select(Property)):
        if MODE == "live":
            prop.active = False
    db.commit()
    return {"ok": True}

@app.post("/api/sync")
def sync(db=Depends(session)):
    if MODE == "live":
        return {"count": google.sync_properties(db)}
    for prop in db.scalars(select(Property)):
        prop.synced = now()
    db.commit()
    return {"count": 50}

@app.get("/api/properties")
def properties(db=Depends(session)):
    rows = db.execute(select(Page.property_id, Page.status, func.count(), func.max(Page.inspected))
                      .group_by(Page.property_id, Page.status))
    stats, last = {}, {}
    for pid, status, count, stamp in rows:
        stats.setdefault(pid, {})[status] = count
        last[pid] = max(last.get(pid, ""), stamp or "")
    return [{**as_dict(prop), "counts": stats.get(prop.id, {}), "inspected": last.get(prop.id) or None}
            for prop in db.scalars(select(Property).order_by(Property.name))]

STATUSES = Literal["Indexed", "Not indexed", "Excluded", "Uninspected", "Unknown", "Error"]

@app.get("/api/pages")
def pages(pid: int | None = None, q: str = Query("", max_length=8192), status: STATUSES | None = None,
          kind: str = Query("", max_length=8192),
          sort: Literal["url", "kind", "status", "inspected"] = "url", desc: bool = False,
          skip: int = Query(0, ge=0), limit: int = Query(25, ge=1, le=200), db=Depends(session)):
    query = select(Page)
    if pid is not None:
        query = query.where(Page.property_id == pid)
    types = select(Page.kind).distinct().order_by(Page.kind)
    if pid is not None:
        types = types.where(Page.property_id == pid)
    if kind:
        query = query.where(Page.kind == kind)
    if q:
        query = query.where(Page.url.contains(q, autoescape=True))
    if status:
        query = query.where(Page.status == status)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    column = getattr(Page, sort)
    rows = db.scalars(query.order_by(column.desc() if desc else column.asc(), Page.id).offset(skip).limit(limit))
    return {"total": total, "types": list(db.scalars(types)), "rows": [serialize_page(row) for row in rows]}

@app.get("/api/pages/{uid}")
def detail(uid: int, db=Depends(session)):
    page = page_row(db, uid)
    records = db.scalars(select(Inspection).where(Inspection.page_id == uid).order_by(Inspection.id.desc()).limit(100))
    return {**serialize_page(page), "result": page.result, "property": db.get(Property, page.property_id).name,
            "history": [as_dict(row) for row in records]}

class ImportInput(BaseModel):
    text: str = Field(max_length=4_000_000)
    csv: bool = False

@app.post("/api/properties/{pid}/import")
def add_pages(pid: int, body: ImportInput, db=Depends(session)):
    prop = require_active(db, pid)
    try:
        values = list(csv_urls(body.text)) if body.csv else body.text.splitlines()
    except csv.Error as exc:
        raise HTTPException(422, f"Invalid CSV: {exc}") from exc
    return import_pages(db, prop, ((value, "CSV" if body.csv else "Manual", None, "Unknown")
                                   for value in values if value.strip()))

class Selection(BaseModel):
    ids: list[int] = Field(default_factory=list, max_length=10000)

class InspectInput(Selection):
    mode: Literal["selected", "Uninspected", "Not indexed", "stale", "all"] = "selected"
    stale: int = Field(30, ge=1, le=3650)

@app.post("/api/inspect")
def inspect(body: InspectInput, pid: int | None = None, db=Depends(session)):
    if body.mode == "selected" and not body.ids:
        raise HTTPException(422, "Select at least one URL.")
    props = [require_active(db, pid)] if pid else db.scalars(select(Property).where(Property.active)).all()
    if body.mode == "selected" and not pid:
        prop_ids = set(db.scalars(select(Page.property_id).where(Page.id.in_(body.ids))))
        props = [prop for prop in props if prop.id in prop_ids]
    if not props:
        raise HTTPException(409, "No authorized properties match this action.")
    return {"jobs": [enqueue(db, prop, body.mode, body.ids, body.stale).id for prop in props]}

class SitemapInput(BaseModel):
    url: str = Field(min_length=1, max_length=8192)
    submit: bool = False

@app.get("/api/sitemaps/{pid}")
def sitemaps(pid: int, db=Depends(session)):
    property_row(db, pid)
    return [as_dict(row) for row in db.scalars(select(Sitemap).where(Sitemap.property_id == pid).order_by(Sitemap.url))]

@app.post("/api/sitemaps/{pid}")
def add_sitemap(pid: int, body: SitemapInput, db=Depends(session)):
    prop = require_active(db, pid)
    if not belongs(prop.name, body.url):
        raise HTTPException(422, "Sitemap URL must belong to the selected property.")
    url = normalize(body.url)
    if body.submit:
        connection = db.get(Connection, 1)
        if MODE != "live" or not connection or google.WRITE not in connection.scope.split():
            raise HTTPException(403, "Enable sitemap write access in Settings first.")
        google.call(db, "PUT", google.sitemap_endpoint(prop) + "/" + quote(url, safe=""))
    row = sitemap_row(db, prop, url)
    if body.submit:
        row.info = {**(row.info or {}), "submittedFromMonitor": now()}
    db.commit()
    return as_dict(row)

@app.post("/api/sitemaps/{pid}/refresh")
def sitemap_sync(pid: int, db=Depends(session)):
    prop = require_active(db, pid)
    if MODE == "live":
        refresh_sitemaps(db, prop)
    return {"ok": True}

class DiscoveryInput(BaseModel):
    urls: list[str] = Field(default_factory=list, max_length=250)

@app.post("/api/properties/{pid}/discover")
def discover_urls(pid: int, body: DiscoveryInput, db=Depends(session)):
    prop = require_active(db, pid)
    if not all(belongs(prop.name, url) for url in body.urls):
        raise HTTPException(422, "Every sitemap URL must belong to this property.")
    return {"job": enqueue_discovery(db, prop, body.urls).id}

@app.get("/api/jobs")
def jobs(db=Depends(session)):
    jobs = db.scalars(select(Job).order_by(Job.id.desc()).limit(200)).all()
    counts = {}
    for jid, status, count in db.execute(select(Item.job_id, Item.state, func.count()).where(
            Item.job_id.in_([job.id for job in jobs])).group_by(Item.job_id, Item.state)):
        counts.setdefault(jid, {})[status] = count
    return [{**as_dict(job), "counts": counts.get(job.id, {})} for job in jobs]

@app.post("/api/jobs/{jid}/{action}")
def job_action(jid: int, action: Literal["cancel", "resume"], db=Depends(session)):
    job = db.get(Job, jid)
    if not job:
        raise HTTPException(404, "Job not found.")
    if action == "cancel" and job.state in {"running", "queued"}:
        job.state, job.message = "cancelled", "Cancelled. An in-flight request may still finish."
    elif action == "resume" and job.state in {"cancelled", "failed", "partial"}:
        require_active(db, job.property_id)
        for item in db.scalars(select(Item).where(Item.job_id == jid, Item.state.in_(["failed", "pending"]))):
            item.state, item.attempts, item.due, item.error = "pending", 0, now(), None
        job.state, job.message = "queued", None
    else:
        raise HTTPException(409, "That action is unavailable for this job state.")
    db.commit()
    return {"ok": True}

class ReviewInput(Selection):
    reason: str = Field("Needs manual review", min_length=1, max_length=500)

@app.post("/api/reviews")
def review_add(body: ReviewInput, db=Depends(session)):
    from sqlalchemy.dialects.sqlite import insert
    pages = db.scalars(select(Page.id).where(Page.id.in_(body.ids)))
    for uid in pages:
        db.execute(insert(Review).values(page_id=uid, reason=body.reason).on_conflict_do_nothing(index_elements=["page_id"]))
    db.commit()
    return {"ok": True}

@app.get("/api/reviews")
def reviews(db=Depends(session)):
    rows = db.execute(select(Review, Page).join(Page).order_by(Review.id.desc()))
    return [{**as_dict(row), "page": serialize_page(page)} for row, page in rows]

class ReviewUpdate(BaseModel):
    notes: str | None = Field(None, max_length=10000)
    requested: bool = False

@app.post("/api/reviews/{rid}")
def review_update(rid: int, body: ReviewUpdate, db=Depends(session)):
    row = db.get(Review, rid)
    if not row:
        raise HTTPException(404, "Review not found.")
    if body.notes is not None:
        row.notes = body.notes
    if body.requested and not row.requested:
        row.requested = now()
    db.commit()
    return as_dict(row)

@app.get("/api/history")
def history(pid: int | None = None, start: str = Query("", pattern=r"^(\d{4}-\d{2}-\d{2})?$"),
            end: str = Query("", pattern=r"^(\d{4}-\d{2}-\d{2})?$"), skip: int = Query(0, ge=0), db=Depends(session)):
    query = select(Inspection, Page.url).join(Page)
    if pid:
        query = query.where(Page.property_id == pid)
    if start:
        query = query.where(Inspection.stamp >= start)
    if end:
        query = query.where(Inspection.stamp < end + "U")
    date = func.substr(Inspection.stamp, 1, 10)
    series = query.where(Inspection.previous == "Not indexed", Inspection.status == "Indexed").with_only_columns(
        date, func.count(func.distinct(Inspection.page_id))).group_by(date).order_by(date)
    return {"series": [{"date": day, "count": count} for day, count in db.execute(series)],
            "total": db.scalar(select(func.count()).select_from(query.subquery())),
            "rows": [{**as_dict(row), "url": url} for row, url in db.execute(
                query.order_by(Inspection.stamp.desc(), Inspection.id.desc()).offset(skip).limit(50))]}

class Preferences(BaseModel):
    timezone: str = Field("Asia/Kolkata", max_length=100)
    theme: Literal["light", "dark", "system"] = "light"
    site_minute: int = Field(60, ge=1, le=600)
    site_day: int = Field(2000, ge=1, le=2000)
    project_minute: int = Field(600, ge=1, le=15000)
    project_day: int = Field(10000000, ge=1, le=10000000)
    retention: int = Field(0, ge=0, le=3650)
    discover: int = Field(0, ge=0, le=525600)
    new: int = Field(0, ge=0, le=525600)
    recheck: int = Field(0, ge=0, le=525600)
    sync: int = Field(0, ge=0, le=525600)

@app.post("/api/health")
def health(db=Depends(session)):
    if MODE == "demo":
        return {"checked": now()}
    try:
        google.call(db, "GET", google.SITES)
    except google.GoogleError as exc:
        save_setting(db, "api_health", {"checked": now(), "error": str(exc)})
        db.commit()
        raise
    save_setting(db, "api_health", {"checked": now(), "error": None})
    db.commit()
    return {"checked": now()}

@app.get("/api/settings")
def settings(db=Depends(session)):
    row = db.get(Connection, 1)
    return {"mode": MODE, "configured": google.configured(), "connected": bool(row and not row.error),
            "error": row.error if row else None, "write": bool(row and google.WRITE in row.scope.split()),
            "preferences": Preferences(**setting(db, "preferences", {})).model_dump(),
            "health": setting(db, "api_health", {}),
            "schedules": {key: setting(db, "schedule:" + key, {}) for key in ("discover", "new", "recheck", "sync")}}

@app.post("/api/settings")
def save_preferences(body: Preferences, db=Depends(session)):
    try:
        ZoneInfo(body.timezone)
    except (KeyError, ValueError):
        raise HTTPException(422, "Enter a valid IANA timezone, such as Asia/Kolkata.")
    old = setting(db, "preferences", {})
    for key in ("discover", "new", "recheck", "sync"):
        if getattr(body, key) != old.get(key, 0):
            save_setting(db, "schedule:" + key, {})
    save_setting(db, "preferences", body.model_dump())
    db.commit()
    return {"ok": True}

@app.post("/api/export")
def export(body: Selection, db=Depends(session)):
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(["url", "property", "status", "type", "inspected", "source"])
    query = select(Page, Property.name).join(Property).order_by(Page.id)
    if body.ids:
        query = query.where(Page.id.in_(body.ids))
    for page, name in db.execute(query):
        values = (page.url, name, page.status, page.kind, page.inspected, page.source)
        writer.writerow([("'" + value) if value and value.startswith(("=", "+", "-", "@", "\t", "\r", "\n"))
                         else value for value in values])
    return Response(stream.getvalue(), media_type="text/csv", headers={"Content-Disposition": 'attachment; filename="urls.csv"'})

@app.get("/api/backup")
def backup():
    with sqlite3.connect(DB) as source, sqlite3.connect(":memory:") as target:
        source.backup(target)
        blob = target.serialize()
    return Response(blob, media_type="application/octet-stream",
                    headers={"Content-Disposition": f'attachment; filename="{MODE}-backup.sqlite3"'})

dist = ROOT / "frontend/dist"
if (dist / "index.html").is_file():
    app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
else:
    @app.get("/")
    def missing_build():
        return HTMLResponse("Run setup.bat to build the dashboard.", 503)

