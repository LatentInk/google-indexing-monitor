import base64
import hashlib
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import quote, urlencode

import httpx
from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy import select

from .db import Connection, Property, now

ORIGIN = os.getenv("APP_ORIGIN", "http://localhost:8000").rstrip("/")
REDIRECT = ORIGIN + "/api/oauth/callback"
CLIENT = os.getenv("GOOGLE_CLIENT_ID")
SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
KEY = os.getenv("TOKEN_KEY")
READ = "https://www.googleapis.com/auth/webmasters.readonly"
WRITE = "https://www.googleapis.com/auth/webmasters"
TOKEN = "https://oauth2.googleapis.com/token"
SITES = "https://www.googleapis.com/webmasters/v3/sites"
INSPECT = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"

class GoogleError(Exception):
    def __init__(self, message, status=502, retry_after=0):
        super().__init__(message)
        self.status = status
        self.retry_after = retry_after

def configured():
    if not (CLIENT and SECRET and KEY):
        return False
    try:
        Fernet(KEY)
    except (ValueError, TypeError):
        return False
    return True

def authorization(write=False):
    verifier = secrets.token_urlsafe(48)
    state = secrets.token_urlsafe(32)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    params = dict(client_id=CLIENT, redirect_uri=REDIRECT, response_type="code", scope=WRITE if write else READ,
                  access_type="offline", prompt="consent select_account", state=state,
                  code_challenge=challenge, code_challenge_method="S256")
    return state, verifier, "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params)

def request(method, url, **kwargs):
    try:
        with httpx.Client(timeout=20, trust_env=False) as client:
            response = client.request(method, url, **kwargs)
    except httpx.HTTPError as exc:
        raise GoogleError("Google could not be reached. Try again shortly.", 503) from exc
    if response.is_error:
        try:
            error = response.json().get("error")
        except ValueError:
            error = None
        quota = isinstance(error, dict) and any(e.get("reason") in {
            "quotaExceeded", "rateLimitExceeded", "userRateLimitExceeded", "dailyLimitExceeded"
        } for e in error.get("errors", []))
        status = 429 if quota else response.status_code
        messages = {400: "Google rejected the request.", 401: "Reconnect your Google account.",
                    403: "Google denied access. Check the API, property permissions and OAuth scope.",
                    429: "Google reported a quota or rate limit."}
        retry = response.headers.get("Retry-After", "")
        raise GoogleError(messages.get(status, f"Google returned HTTP {status}."), status, int(retry) if retry.isdigit() else 0)
    try:
        return response.json() if response.content else {}
    except ValueError as exc:
        raise GoogleError("Google returned invalid JSON.") from exc

def exchange(code, verifier):
    token = request("POST", TOKEN, data=dict(client_id=CLIENT, client_secret=SECRET, redirect_uri=REDIRECT,
                    grant_type="authorization_code", code=code, code_verifier=verifier))
    scopes = token.get("scope", "").split()
    if not token.get("refresh_token") or not token.get("access_token") or not {READ, WRITE}.intersection(scopes):
        raise GoogleError("Grant Search Console access and reconnect to obtain offline authorization.", 400)
    return token

def store_token(row, token):
    row.token = Fernet(KEY).encrypt(json.dumps(token).encode()).decode()
    row.scope = token["scope"]
    row.expires = (datetime.now(timezone.utc) + timedelta(seconds=max(0, token.get("expires_in", 3600)-60))).isoformat()
    row.error = None

def call(db, method, url, **kwargs):
    row = db.get(Connection, 1)
    if not row or row.error:
        raise GoogleError("Connect your Google account in Settings.", 401)
    try:
        token = json.loads(Fernet(KEY).decrypt(row.token.encode()))
    except (InvalidToken, ValueError, TypeError) as exc:
        raise GoogleError("Stored Google credentials could not be decrypted. Check TOKEN_KEY or reconnect.", 401) from exc
    if row.expires <= now():
        try:
            updated = request("POST", TOKEN, data=dict(client_id=CLIENT, client_secret=SECRET,
                              grant_type="refresh_token", refresh_token=token["refresh_token"]))
        except GoogleError as exc:
            if exc.status in {400, 401, 403}:
                row.error = "Google authorization expired or was revoked. Reconnect in Settings."
                db.commit()
                raise GoogleError(row.error, 401) from exc
            raise
        token.update(updated)
        store_token(row, token)
        db.commit()
    try:
        return request(method, url, headers={"Authorization": "Bearer " + token["access_token"]}, **kwargs)
    except GoogleError as exc:
        if exc.status == 401:
            row.error = str(exc)
            db.commit()
        raise

def sync_properties(db):
    entries = call(db, "GET", SITES).get("siteEntry", [])
    existing = {p.name: p for p in db.scalars(select(Property))}
    stamp = now()
    for p in existing.values():
        p.active = False
    for entry in entries:
        name, permission = entry["siteUrl"], entry["permissionLevel"]
        row = existing.get(name)
        if row is None:
            row = Property(name=name)
            db.add(row)
        row.permission = permission
        row.active = permission in {"siteOwner", "siteFullUser", "siteRestrictedUser"}
        row.synced = stamp
    db.commit()
    return len(entries)

def sitemap_endpoint(prop):
    return SITES + "/" + quote(prop.name, safe="") + "/sitemaps"

def inspection_data(raw):
    inspection = (raw or {}).get("inspectionResult") or {}
    data = inspection.get("indexStatusResult") or {}
    verdict = data.get("verdict")
    if verdict == "PASS":
        status = "Indexed"
    elif verdict == "FAIL":
        status = "Not indexed"
    elif verdict in {"NEUTRAL", "PARTIAL"}:
        status = "Excluded"
    else:
        status = "Unknown"
    return status, data

