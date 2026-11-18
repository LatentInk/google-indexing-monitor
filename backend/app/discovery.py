import csv
import gzip
import http.client
import io
import ipaddress
import re
import socket
import ssl
from time import monotonic
from collections import deque
from urllib.parse import urljoin, urlsplit, urlunsplit

from defusedxml import ElementTree
from sqlalchemy import select
from sqlalchemy.dialects.sqlite import insert

from .db import Page, Property, Sitemap, now
from .google import call, sitemap_endpoint
from .url_types import classify_url, sitemap_type

MAX_XML = 16 * 1024 * 1024

def normalize(value):
    value = value.strip()
    if len(value) > 8192 or re.search(r"[\\\x00-\x20\x7f]", value):
        raise ValueError("URL contains unsafe characters or is too long.")
    parts = urlsplit(value)
    if parts.scheme not in {"http", "https"} or not parts.hostname or parts.username is not None:
        raise ValueError("Use an absolute HTTP or HTTPS URL without credentials.")
    host = parts.hostname.encode("idna").decode().lower().rstrip(".")
    if not re.fullmatch(r"[a-z0-9.-]+", host):
        raise ValueError("Invalid hostname.")
    default = 443 if parts.scheme == "https" else 80
    port = parts.port
    netloc = host + (f":{port}" if port and port != default else "")
    path = parts.path or "/"
    if any(segment in {".", ".."} for segment in re.sub("(?i)%2e", ".", path).split("/")):
        raise ValueError("Dot path segments are unsupported.")
    if re.search("(?i)%2f|%5c", path):
        raise ValueError("Encoded path separators are unsupported.")
    return urlunsplit((parts.scheme, netloc, path, parts.query, ""))

def belongs(name, url):
    try:
        url = normalize(url)
        if name.startswith("sc-domain:"):
            host = urlsplit(url).hostname
            root = name[10:].lower().encode("idna").decode()
            return host == root or host.endswith("." + root)
        return url.startswith(normalize(name))
    except (ValueError, UnicodeError):
        return False

def best_property(properties, url):
    matches = [p for p in properties if p.active and belongs(p.name, url)]
    return max(matches, key=lambda p: (not p.name.startswith("sc-domain:"), len(p.name)), default=None)

def import_pages(db, prop, records):
    added = rejected = duplicates = 0
    for value, source, modified, kind in records:
        try:
            url = normalize(value)
        except (ValueError, UnicodeError):
            rejected += 1
            continue
        if not belongs(prop.name, url):
            rejected += 1
            continue
        kind = classify_url(url, source, kind)
        stmt = insert(Page).values(property_id=prop.id, url=url, source=source, modified=modified, kind=kind)
        result = db.execute(stmt.on_conflict_do_nothing(index_elements=["property_id", "url"]))
        if result.rowcount:
            added += 1
        else:
            duplicates += 1
            if sitemap_type(source):
                page = db.scalar(select(Page).where(Page.property_id == prop.id, Page.url == url))
                if not sitemap_type(page.source):
                    page.kind, page.source = kind, source
                    if modified:
                        page.modified = modified
    db.commit()
    return dict(added=added, rejected=rejected, duplicates=duplicates)

def csv_urls(text):
    rows = csv.reader(io.StringIO(text.lstrip("\ufeff")), strict=True)
    first = next(rows, [])
    headers = [part.strip().lower() for part in first]
    index = headers.index("url") if "url" in headers else 0
    if "url" not in headers and first:
        yield first[0]
    for row in rows:
        if len(row) > index and row[index].strip():
            yield row[index]

def public_address(host, port):
    results = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    addresses = [ipaddress.ip_address(item[4][0]) for item in results]
    if not addresses or any(not ip.is_global or ip.is_multicast or (
            isinstance(ip, ipaddress.IPv6Address) and (ip.ipv4_mapped or ip.sixtofour or ip.teredo))
            for ip in addresses):
        raise ValueError("Sitemap host must resolve exclusively to public addresses.")
    return str(addresses[0])

def fetch(prop, url):
    # Pin the socket to the validated address while keeping TLS SNI and certificate checks on the hostname.
    for _ in range(5):
        url = normalize(url)
        if not belongs(prop.name, url):
            raise ValueError("Sitemap URL is outside the authorized property.")
        parts = urlsplit(url)
        port = 443 if parts.scheme == "https" else 80
        if parts.port not in {None, port}:
            raise ValueError("Sitemap fetching requires a standard HTTP(S) port.")
        address = public_address(parts.hostname, port)
        if port == 443:
            connection = http.client.HTTPSConnection(parts.hostname, port, timeout=8, context=ssl.create_default_context())
        else:
            connection = http.client.HTTPConnection(parts.hostname, port, timeout=8)
        connection._create_connection = lambda _, timeout, source: socket.create_connection((address, port), timeout, source)
        try:
            target = urlunsplit(("", "", parts.path, parts.query, ""))
            connection.request("GET", target, headers={"User-Agent": "GoogleIndexingMonitor/1.0", "Accept-Encoding": "identity"})
            response = connection.getresponse()
            if response.status in {301, 302, 303, 307, 308} and response.getheader("Location"):
                next_url = urljoin(url, response.getheader("Location"))
                if port == 443 and urlsplit(next_url).scheme != "https":
                    raise ValueError("Unsafe HTTPS downgrade.")
                url = next_url
                continue
            if response.status != 200:
                raise ValueError(f"Sitemap returned HTTP {response.status}.")
            blob = bytearray()
            deadline = monotonic() + 20
            while chunk := response.read1(64 * 1024):
                blob.extend(chunk)
                if len(blob) > MAX_XML:
                    raise ValueError("Sitemap exceeds the file size limit.")
                if monotonic() > deadline:
                    raise ValueError("Sitemap download timed out.")
            return bytes(blob)
        finally:
            connection.close()
    raise ValueError("Too many sitemap redirects.")

def parse_xml(blob):
    if blob.startswith(b"\x1f\x8b"):
        with gzip.GzipFile(fileobj=io.BytesIO(blob)) as stream:
            blob = stream.read(MAX_XML + 1)
    if len(blob) > MAX_XML:
        raise ValueError("Sitemap exceeds the decompressed size limit.")
    root = ElementTree.fromstring(blob, forbid_dtd=True)
    local = lambda tag: tag.rsplit("}", 1)[-1]
    kind = local(root.tag)
    if kind not in {"urlset", "sitemapindex"}:
        raise ValueError("Expected a URL set or sitemap index.")
    namespace = root.tag[:-len(kind)]
    child = namespace + ("url" if kind == "urlset" else "sitemap")
    entries = []
    for row in root.findall(child):
        loc = row.findtext(namespace + "loc")
        if loc and loc.strip():
            entries.append((loc.strip(), row.findtext(namespace + "lastmod")))
    return kind, entries

def sitemap_row(db, prop, url):
    row = db.scalar(select(Sitemap).where(Sitemap.property_id == prop.id, Sitemap.url == url))
    if not row:
        row = Sitemap(property_id=prop.id, url=url)
        db.add(row)
    return row

def refresh_sitemaps(db, prop):
    for info in call(db, "GET", sitemap_endpoint(prop)).get("sitemap", []):
        if belongs(prop.name, info["path"]):
            sitemap_row(db, prop, normalize(info["path"])).info = info
    db.commit()

def discover(db, prop, urls, should_stop):
    if not urls:
        root = "https://" + prop.name[10:] + "/" if prop.name.startswith("sc-domain:") else prop.name
        urls = list(db.scalars(select(Sitemap.url).where(Sitemap.property_id == prop.id)))
        urls += [urljoin(root, file) for file in ("sitemap.xml", "sitemap_index.xml")]
    pending = deque((url, 0) for url in urls)
    seen = set()
    added = failed = 0
    while pending and len(seen) < 250 and not should_stop():
        url, depth = pending.popleft()
        try:
            url = normalize(url)
        except (ValueError, UnicodeError):
            failed += 1
            continue
        if url in seen or depth > 8 or not belongs(prop.name, url):
            continue
        seen.add(url)
        error = None
        try:
            kind, entries = parse_xml(fetch(prop, url))
            if kind == "sitemapindex":
                pending.extend((loc, depth + 1) for loc, _ in entries[:251])
            else:
                added += import_pages(db, prop, ((loc, url, mod, "Unknown") for loc, mod in entries))["added"]
        except Exception as exc:
            from defusedxml.common import DefusedXmlException
            from xml.etree.ElementTree import ParseError
            if not isinstance(exc, (ValueError, OSError, EOFError, http.client.HTTPException, ParseError, DefusedXmlException)):
                raise
            error = str(exc)[:250]
            failed += 1
        row = sitemap_row(db, prop, url)
        row.error, row.fetched = error, now()
        db.commit()
    return added, failed, bool(pending)

