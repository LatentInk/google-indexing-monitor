import re
from urllib.parse import parse_qsl, unquote, urlsplit

TYPES = {
    "post": "Post", "blog": "Post", "article": "Post", "news": "Post", "journal": "Post",
    "page": "Page", "category": "Category", "post-category": "Category",
    "tag": "Tag", "post-tag": "Tag", "author": "Author", "user": "Author",
    "product": "Product", "product-cat": "Product category", "product-category": "Product category",
    "product-tag": "Product tag", "collection": "Collection", "portfolio": "Portfolio",
    "service": "Service", "event": "Event", "attachment": "Media",
}
STATIC_PAGES = {"about", "about-us", "contact", "contact-us", "privacy-policy",
                "terms", "terms-and-conditions", "disclaimer", "faq"}

def named_type(slug):
    return TYPES.get(slug) or TYPES.get(slug.removesuffix("s")) or TYPES.get(slug.removesuffix("ies") + "y")

def sitemap_type(source):
    filename = urlsplit(source or "").path.rsplit("/", 1)[-1].lower().replace("_", "-")
    match = re.fullmatch(r"(?:wp-sitemap-(?:posts|taxonomies)-([a-z][a-z0-9-]*?)(?:-\d+)?"
                         r"|wp-sitemap-(users)(?:-\d+)?"
                         r"|([a-z][a-z0-9-]*?)-sitemap(?:-?\d+)?"
                         r"|sitemap-([a-z][a-z0-9-]*?)(?:-?\d+)?)\.xml(?:\.gz)?", filename)
    if not match:
        return None
    slug = next(part for part in match.groups() if part)
    if slug in {"index", "general", "main"}:
        return None
    return named_type(slug) or slug.replace("-", " ").capitalize()

def classify_url(url, source=None, existing="Unknown"):
    parts = urlsplit(url)
    segments = [unquote(segment).lower() for segment in parts.path.split("/") if segment]
    if not segments and not parts.query:
        return "Homepage"
    typed = sitemap_type(source)
    if typed:
        return typed
    if existing not in {"Unknown", "Other"}:
        return existing
    params = {key for key, _ in parse_qsl(parts.query)}
    for key, kind in (("p", "Post"), ("page_id", "Page"), ("cat", "Category"),
                      ("tag", "Tag"), ("author", "Author"), ("s", "Search results")):
        if key in params:
            return kind
    if not segments:
        return "Homepage"
    if re.search(r"\.(?:pdf|jpg|jpeg|png|gif|webp|svg|mp4|zip)$", segments[-1]):
        return "Media"
    if len(segments) >= 2 and segments[-2] == "page" and segments[-1].isdigit():
        return "Pagination"
    for segment in reversed(segments[:-1]):
        kind = named_type(segment)
        if kind:
            return kind
    if segments[-1].removesuffix(".html") in STATIC_PAGES:
        return "Page"
    for index, segment in enumerate(segments[:-2]):
        if re.fullmatch(r"(?:19|20)\d{2}", segment) and re.fullmatch(r"0[1-9]|1[0-2]", segments[index + 1]):
            return "Post"
    return "Other"
