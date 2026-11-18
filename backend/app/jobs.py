import json
import logging
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, insert, select, update

from . import google
from .db import Attempt, Inspection, Item, Job, MODE, Page, Property, Session, now, save_setting, setting
from .discovery import discover, refresh_sitemaps

log = logging.getLogger("monitor.jobs")
ACTIVE = {"queued", "running"}

def offset(seconds):
    return (datetime.now(timezone.utc) + timedelta(seconds=seconds)).isoformat(timespec="microseconds")

def enqueue(db, prop, mode, ids=(), stale=30):
    query = select(Page.id).where(Page.property_id == prop.id)
    if mode == "selected":
        query = query.where(Page.id.in_(ids))
    elif mode in {"Uninspected", "Not indexed"}:
        query = query.where(Page.status == mode)
    elif mode == "stale":
        query = query.where(Page.inspected < offset(-stale * 86400))
    query = query.where(~Page.id.in_(select(Item.page_id).join(Job).where(
        Job.state.in_(ACTIVE), Item.state == "pending")))
    job = Job(property_id=prop.id, state="queued", created=now())
    db.add(job)
    db.flush()
    db.execute(insert(Item).from_select(["job_id", "page_id", "due", "state", "attempts"],
        query.with_only_columns(*item_columns(job.id))))
    db.commit()
    return job

def item_columns(job_id):
    from sqlalchemy import literal
    return (literal(job_id), Page.id, literal(now()), literal("pending"), literal(0))

def enqueue_discovery(db, prop, urls):
    job = db.scalar(select(Job).where(Job.property_id == prop.id, Job.kind == "discover", Job.state.in_(ACTIVE)))
    if not job:
        job = Job(property_id=prop.id, state="queued", kind="discover", payload={"urls": urls}, created=now())
        db.add(job)
        db.commit()
    return job

def reserve(db, prop, settings):
    for period, site_limit, project_limit in ((60, settings.get("site_minute", 60), settings.get("project_minute", 600)),
                                               (86400, settings.get("site_day", 2000), settings.get("project_day", 10000000))):
        for property_id, limit in ((prop.id, site_limit), (None, project_limit)):
            query = select(Attempt.stamp).where(Attempt.stamp > offset(-period))
            if property_id is not None:
                query = query.where(Attempt.property_id == property_id)
            stamp = db.scalar(query.order_by(Attempt.stamp.desc()).offset(limit - 1).limit(1))
            if stamp:
                return (datetime.fromisoformat(stamp) + timedelta(seconds=period + 1)).isoformat(timespec="microseconds")
    db.add(Attempt(property_id=prop.id, stamp=now()))
    return None

def demo_result(page):
    status = page.status if page.status in {"Indexed", "Not indexed", "Excluded"} else (
        "Indexed" if page.id % 3 else "Not indexed")
    return {"inspectionResult": {"indexStatusResult": {
        "verdict": {"Indexed": "PASS", "Not indexed": "FAIL", "Excluded": "NEUTRAL"}[status],
        "coverageState": {"Indexed": "Submitted and indexed", "Not indexed": "Crawled - currently not indexed",
                          "Excluded": "Alternate page with proper canonical tag"}[status],
        "lastCrawlTime": offset(-86400), "userCanonical": page.url,
        "googleCanonical": page.url if status == "Indexed" else None, "crawledAs": "MOBILE",
        "robotsTxtState": "ALLOWED", "pageFetchState": "SUCCESSFUL",
    }}}

def inspect_item(db, prop, item, settings):
    page = db.get(Page, item.page_id)
    if MODE == "live":
        due = reserve(db, prop, settings)
        if due:
            db.execute(update(Item).where(Item.job_id == item.job_id, Item.state == "pending",
                       Item.due < due).values(due=due))
            db.get(Job, item.job_id).message = f"Waiting for quota until {due}"
            db.commit()
            return
    item.attempts += 1
    db.commit()
    raw = error = None
    try:
        raw = demo_result(page) if MODE == "demo" else google.call(
            db, "POST", google.INSPECT, json={"siteUrl": prop.name, "inspectionUrl": page.url, "languageCode": "en-US"})
        status, _ = google.inspection_data(raw)
    except google.GoogleError as exc:
        error = str(exc)
        if (exc.status in {408, 429} or exc.status >= 500) and item.attempts < 4:
            delay = max(exc.retry_after, (60 if exc.status == 429 else 2) * 2 ** (item.attempts - 1))
            item.due = offset(delay + random.uniform(0, 2))
            item.error = error
            if exc.status == 429:
                save_setting(db, "quota_pause", item.due)
            db.commit()
            return
        status = "Error"
    stamp = now()
    previous = google.inspection_data(page.result)[0] if page.status == "Error" and page.result else page.status
    db.add(Inspection(page_id=page.id, stamp=stamp, previous=previous, status=status, error=error, result=raw))
    page.inspected, page.status, page.error = stamp, status, error
    if raw is not None:
        page.result = raw
    item.state, item.error = ("failed" if error else "done"), error
    db.commit()

def mark_running(db, job):
    changed = db.execute(update(Job).where(Job.id == job.id, Job.state.in_(ACTIVE)).values(
        state="running", message=None)).rowcount
    db.commit()
    return bool(changed)

def step(db, stop):
    settings = setting(db, "preferences", {})
    jobs = db.scalars(select(Job).where(Job.state.in_(ACTIVE)).order_by(Job.id)).all()
    for job in jobs:
        if stop.is_set():
            return
        prop = db.get(Property, job.property_id)
        if not prop.active:
            job.state, job.message = "failed", "Property access is unavailable."
            db.commit()
            continue
        if job.kind == "discover":
            if not mark_running(db, job):
                continue
            warning = ""
            if MODE == "live" and not job.payload["urls"]:
                try:
                    refresh_sitemaps(db, prop)
                except google.GoogleError as exc:
                    warning = f" Submitted sitemap refresh: {exc}"
            def cancelled():
                with Session() as check:
                    return stop.is_set() or check.get(Job, job.id).state == "cancelled" or not check.get(Property, prop.id).active
            added, failed, limited = discover(db, prop, job.payload["urls"], cancelled) if MODE == "live" else (0, 0, False)
            db.refresh(job)
            if job.state != "cancelled" and not stop.is_set():
                job.state = "partial" if failed or limited or warning else "done"
                job.message = f"{added} added, {failed} sitemap failures." + (" Discovery limit reached." if limited else "") + warning
                prop.synced = now()
            db.commit()
            return
        item = db.scalar(select(Item).where(Item.job_id == job.id, Item.state == "pending", Item.due <= now()).order_by(Item.id))
        if item:
            if MODE == "live" and setting(db, "quota_pause", "") > now():
                continue
            if not mark_running(db, job):
                continue
            inspect_item(db, prop, item, settings)
            return
        counts = dict(db.execute(select(Item.state, func.count()).where(Item.job_id == job.id).group_by(Item.state)).all())
        if not counts.get("pending"):
            state = "partial" if counts.get("failed") and counts.get("done") else "failed" if counts.get("failed") else "done"
            message = db.scalar(select(Item.error).where(Item.job_id == job.id, Item.state == "failed")
                                .order_by(Item.id.desc()).limit(1)) if counts.get("failed") else None
            db.execute(update(Job).where(Job.id == job.id, Job.state.in_(ACTIVE)).values(state=state, message=message))
            db.commit()

def schedules(db):
    prefs = setting(db, "preferences", {})
    stamp = now()
    for operation in ("sync", "discover", "new", "recheck"):
        minutes = prefs.get(operation, 0)
        if not minutes:
            continue
        state = setting(db, "schedule:" + operation, {})
        scheduled = state.get("jobs", [])
        if scheduled:
            states = list(db.scalars(select(Job.state).where(Job.id.in_(scheduled))))
            if any(status in ACTIVE for status in states):
                continue
            state["jobs"] = []
            if states and all(status == "done" for status in states):
                state.update(last=now(), error=None)
            else:
                state["error"] = "Some jobs did not complete successfully. See Inspection Queue."
            save_setting(db, "schedule:" + operation, state)
            db.commit()
        if state.get("next", "") > stamp:
            continue
        state["next"] = offset(minutes * 60)
        scheduled = []
        try:
            if operation == "sync":
                if MODE == "live":
                    google.sync_properties(db)
            else:
                props = db.scalars(select(Property).where(Property.active)).all()
                for prop in props:
                    if operation == "discover":
                        scheduled.append(enqueue_discovery(db, prop, []).id)
                    else:
                        mode = "Uninspected" if operation == "new" else "Not indexed"
                        if db.scalar(select(Page.id).where(Page.property_id == prop.id, Page.status == mode).limit(1)):
                            job = enqueue(db, prop, mode)
                            scheduled.append(job.id)
            if scheduled:
                state.update(jobs=scheduled, error=None)
            else:
                state.update(last=now(), error=None)
        except google.GoogleError as exc:
            state["error"] = str(exc)
        save_setting(db, "schedule:" + operation, state)
        db.commit()
    if setting(db, "maintenance", "") <= stamp:
        db.execute(delete(Attempt).where(Attempt.stamp < offset(-86400)))
        retention = prefs.get("retention", 0)
        if retention:
            db.execute(delete(Inspection).where(Inspection.stamp < offset(-retention * 86400)))
        save_setting(db, "maintenance", offset(3600))
        db.commit()

def run(stop):
    ticks = 0
    while not stop.is_set():
        try:
            with Session() as db:
                if ticks % 50 == 0:
                    schedules(db)
                step(db, stop)
        except Exception:
            log.exception(json.dumps({"event": "worker_iteration_failed"}))
            stop.wait(3)
        ticks += 1
        stop.wait(.2)

