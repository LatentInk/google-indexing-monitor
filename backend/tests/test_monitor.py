import gzip
import threading
from types import SimpleNamespace

import pytest
from alembic import command
from alembic.config import Config
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from backend.app import db, discovery, google, jobs, main

@pytest.fixture
def database(tmp_path):
    engine = create_engine("sqlite:///" + (tmp_path / "test.sqlite3").as_posix())
    db.Base.metadata.create_all(engine)
    factory = sessionmaker(engine, expire_on_commit=False)
    with factory() as session:
        session.add(db.Property(id=1, name="sc-domain:example.com", permission="siteOwner"))
        session.commit()
        yield session
    engine.dispose()

def test_property_mapping():
    props = [SimpleNamespace(name=name, active=True) for name in [
        "sc-domain:example.com", "https://www.example.com/", "https://www.example.com/blog/"]]
    assert discovery.best_property(props, "https://www.example.com/blog/post") is props[2]
    assert discovery.best_property(props, "http://sub.example.com/") is props[0]
    assert discovery.best_property(props, "https://notexample.com/") is None
    assert not discovery.belongs(props[2].name, "https://www.example.com/blog/%2e%2e/admin")
    assert not discovery.belongs(props[2].name, "https://www.example.com/blogger/")

def test_sitemap_xml_and_ssrf(monkeypatch):
    xml = b'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://example.com/post-sitemap.xml</loc></sitemap></sitemapindex>'
    assert discovery.parse_xml(gzip.compress(xml)) == ("sitemapindex", [("https://example.com/post-sitemap.xml", None)])
    assert discovery.parse_xml(b'<urlset><url><loc>https://example.com/</loc><lastmod>2025-01-01</lastmod></url></urlset>')[1][0][1] == "2025-01-01"
    with pytest.raises(ValueError):
        discovery.parse_xml(b"<html/>")
    from defusedxml.common import DefusedXmlException
    with pytest.raises(DefusedXmlException):
        discovery.parse_xml(b'<!DOCTYPE urlset [<!ENTITY a SYSTEM "file:///secret">]><urlset>&a;</urlset>')
    monkeypatch.setattr(discovery.socket, "getaddrinfo", lambda *a, **kw: [(0, 0, 0, "", ("127.0.0.1", 443))])
    with pytest.raises(ValueError, match="public"):
        discovery.public_address("example.com", 443)

def test_duplicate_import_persists(database):
    prop = database.get(db.Property, 1)
    rows = [(url, "CSV", None, "Unknown") for url in [
        "https://example.com", "https://EXAMPLE.com/#anchor", "https://example.net/"]]
    assert discovery.import_pages(database, prop, rows) == {"added": 1, "duplicates": 1, "rejected": 1}
    database.expire_all()
    assert database.scalar(select(db.Page)).url == "https://example.com/"

@pytest.mark.parametrize("verdict,status", [("PASS","Indexed"),("FAIL","Not indexed"),
    ("NEUTRAL","Excluded"),("PARTIAL","Excluded"),("VERDICT_UNSPECIFIED","Unknown"),(None,"Unknown")])
def test_inspection_classification(verdict,status):
    raw = {"inspectionResult":{"indexStatusResult":{"verdict":verdict,"googleCanonical":"https://example.com/"}}}
    assert google.inspection_data(raw)[0] == status
    assert google.inspection_data({}) == ("Unknown", {})

def test_oauth_pkce_refresh_and_revocation(database, monkeypatch):
    from urllib.parse import parse_qs, urlsplit
    monkeypatch.setattr(google, "KEY", Fernet.generate_key())
    monkeypatch.setattr(google, "CLIENT", "example-client")
    state, verifier, url = google.authorization()
    params = parse_qs(urlsplit(url).query)
    assert params["state"] == [state] and params["scope"] == [google.READ]
    assert params["code_challenge_method"] == ["S256"] and verifier not in url
    connection = db.Connection(id=1)
    google.store_token(connection, {"scope":google.READ, "access_token":"old", "refresh_token":"sensitive", "expires_in":0})
    assert "sensitive" not in connection.token
    database.add(connection)
    database.commit()
    connection.expires = jobs.offset(-1)
    calls = []
    def request(method, url, **kwargs):
        calls.append(url)
        if url == google.TOKEN:
            assert kwargs["data"]["refresh_token"] == "sensitive"
            return {"access_token":"fresh","expires_in":3600}
        assert kwargs["headers"]["Authorization"] == "Bearer fresh"
        return {"siteEntry":[{"siteUrl":"sc-domain:new.example","permissionLevel":"siteOwner"}]}
    monkeypatch.setattr(google, "request", request)
    assert google.sync_properties(database) == 1
    assert calls == [google.TOKEN, google.SITES]
    assert not database.get(db.Property, 1).active
    connection.expires = jobs.offset(-1)
    def revoked(*args, **kwargs):
        raise google.GoogleError("invalid_grant",400)
    monkeypatch.setattr(google,"request",revoked)
    with pytest.raises(google.GoogleError, match="revoked"):
        google.call(database, "GET", google.SITES)
    assert database.get(db.Connection, 1).error

def test_rolling_quota(database):
    prop = database.get(db.Property, 1)
    assert jobs.reserve(database, prop, {"site_minute":1}) is None
    database.commit()
    assert jobs.reserve(database, prop, {"site_minute":1}) > db.now()
    second = db.Property(name="sc-domain:other.example", permission="siteOwner")
    database.add(second)
    database.commit()
    assert jobs.reserve(database, second, {"project_minute":1}) > db.now()

def test_bulk_retry_and_partial_outcome(database, monkeypatch):
    monkeypatch.setattr(jobs, "MODE", "live")
    prop = database.get(db.Property, 1)
    discovery.import_pages(database, prop, [(f"https://example.com/{i}", None, None, "Post") for i in range(3)])
    pages = database.scalars(select(db.Page).order_by(db.Page.id)).all()
    job = jobs.enqueue(database, prop, "selected", [pages[0].id, pages[1].id])
    assert database.scalar(select(func.count()).select_from(db.Item)) == 2
    calls = 0
    def inspect(*args, **kwargs):
        nonlocal calls
        calls += 1
        if calls == 1:
            raise google.GoogleError("temporary outage", 503)
        if kwargs["json"]["inspectionUrl"].endswith("/1"):
            raise google.GoogleError("access denied", 403)
        return {"inspectionResult":{"indexStatusResult":{"verdict":"PASS"}}}
    monkeypatch.setattr(google, "call", inspect)
    stop = threading.Event()
    jobs.step(database, stop)
    first = database.scalar(select(db.Item).order_by(db.Item.id))
    assert first.attempts == 1 and first.state == "pending" and first.due > db.now()
    first.due = jobs.offset(-1)
    database.commit()
    for _ in range(3):
        jobs.step(database, stop)
    assert job.state == "partial"
    assert [p.status for p in pages] == ["Indexed", "Error", "Uninspected"]
    assert database.scalar(select(func.count()).select_from(db.Inspection)) == 2
    assert database.scalar(select(func.count()).select_from(db.Attempt)) == 3

def test_http_workflow(database):
    def session():
        yield database
    main.app.dependency_overrides[main.session] = session
    try:
        client = TestClient(main.app, base_url=google.ORIGIN)
        assert client.post("/api/inspect", json={"ids":[1]}).status_code == 403
        headers = {"Origin":google.ORIGIN,"X-Monitor":"1"}
        result = client.post("/api/properties/1/import", json={"text":"https://example.com/about/"}, headers=headers)
        assert result.json()["added"] == 1
        listing = client.get("/api/pages", params={"pid": 1, "kind": "Page"}).json()
        assert listing["total"] == 1
        assert listing["types"] == ["Page"]
        assert client.get("/api/pages", params={"pid": 1, "kind": "Tag"}).json()["total"] == 0
        page = listing["rows"][0]
        assert client.post("/api/inspect", json={"ids":[page["id"]]}, headers=headers).status_code == 200
        jobs.step(database, threading.Event())
        detail = client.get(f'/api/pages/{page["id"]}').json()
        assert len(detail["history"]) == 1
        assert client.get("/api/history").json()["total"] == 1
        assert client.post("/api/reviews", json={"ids":[page["id"]]}, headers=headers).status_code == 200
        review = client.get("/api/reviews").json()[0]
        marked = client.post(f'/api/reviews/{review["id"]}', json={"requested":True}, headers=headers).json()
        assert marked["requested"]
        assert "example.com/about/" in client.post("/api/export",json={},headers=headers).text
    finally:
        main.app.dependency_overrides.clear()


def test_recursive_sitemap_discovery(database, monkeypatch):
    prop = database.get(db.Property, 1)
    root = "https://example.com/sitemap_index.xml"
    post = "https://example.com/post-sitemap2.xml"
    page = "https://example.com/page-sitemap.xml.gz"
    sitemap_data = {
        root: f"<sitemapindex><sitemap><loc>{post}</loc></sitemap><sitemap><loc>{page}</loc></sitemap><sitemap><loc>{root}</loc></sitemap></sitemapindex>".encode(),
        post: b"<urlset><url><loc>https://example.com/news/</loc></url><url><loc>https://outside.test/</loc></url></urlset>",
        page: gzip.compress(b"<urlset><url><loc>https://example.com/about/</loc><lastmod>2025-02-01</lastmod></url></urlset>"),
    }
    monkeypatch.setattr(discovery, "fetch", lambda prop, url: sitemap_data[url])
    assert discovery.discover(database, prop, [root], lambda: False) == (2, 0, False)
    assert discovery.discover(database, prop, [root], lambda: False) == (0, 0, False)
    records = database.scalars(select(db.Page).order_by(db.Page.kind)).all()
    assert [(record.kind, record.status) for record in records] == [("Page", "Uninspected"), ("Post", "Uninspected")]
    assert records[0].source == page and records[0].modified == "2025-02-01"

def test_property_sync_handles_large_account(database, monkeypatch):
    payload = {"siteEntry": [{"siteUrl": f"sc-domain:site-{i}.example", "permissionLevel": "siteOwner"}
                             for i in range(125)]}
    monkeypatch.setattr(google, "call", lambda *args: payload)
    assert google.sync_properties(database) == 125
    assert google.sync_properties(database) == 125
    assert database.scalar(select(func.count()).select_from(db.Property).where(db.Property.active)) == 125

