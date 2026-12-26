import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  copyFileSync,
  cpSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import {
  articleCover,
  pageMetadata,
  relatedArticles,
  structuredData,
} from "./seo.mjs";

const root = resolve(import.meta.dirname, "..");
const site = resolve(root, "site");
const out = resolve(root, "dist");
const domain = "https://indextrack.vercel.app";
const repo = "https://github.com/LatentInk/google-indexing-monitor";
const zip = repo + "/archive/refs/heads/main.zip";
const repoIssues = repo + "/issues";
let revision = process.env.VERCEL_GIT_COMMIT_SHA || "";
if (!revision) {
  try {
    revision = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
    }).trim();
  } catch {
    revision = "main";
  }
}
const routes = [];
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const tick = String.fromCharCode(96);
function inline(s) {
  return escape(s)
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g,
      '<a href="$2">$1</a>',
    )
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(
      new RegExp(tick + "([^" + tick + "]+)" + tick, "g"),
      "<code>$1</code>",
    );
}
function markdown(text) {
  const blocks = text.trim().split(/\r?\n\s*\r?\n/);
  const headingList = [];
  const html = blocks
    .map((block) => {
      if (block.startsWith("~~~"))
        return (
          "<pre><code>" +
          escape(block.split(/\r?\n/).slice(1, -1).join("\n")) +
          "</code></pre>"
        );
      const heading = block.match(/^(#{2,3}) (.+)$/);
      if (heading) {
        const id = slug(heading[2]);
        if (heading[1].length === 2) headingList.push([id, heading[2]]);
        return (
          "<h" +
          heading[1].length +
          ' id="' +
          id +
          '">' +
          inline(heading[2]) +
          "</h" +
          heading[1].length +
          ">"
        );
      }
      const lines = block.split(/\r?\n/);
      if (lines.every((line) => /^- /.test(line)))
        return (
          "<ul>" +
          lines
            .map((line) => "<li>" + inline(line.slice(2)) + "</li>")
            .join("") +
          "</ul>"
        );
      if (lines.every((line) => /^\d+\. /.test(line)))
        return (
          "<ol>" +
          lines
            .map(
              (line) => "<li>" + inline(line.replace(/^\d+\. /, "")) + "</li>",
            )
            .join("") +
          "</ol>"
        );
      if (block.startsWith("> "))
        return "<blockquote>" + inline(block.slice(2)) + "</blockquote>";
      return "<p>" + inline(block.replace(/\r?\n/g, " ")) + "</p>";
    })
    .join("\n");
  return { html, headingList };
}
function articleFile(path) {
  const source = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  const [title, description, category, ...body] = source.split(/\r?\n/);
  const published = body[0]?.match(/^Published: (\d{4}-\d{2}-\d{2})$/)?.[1];
  if (published) body.shift();
  return {
    title: title.replace(/^# /, ""),
    description,
    category,
    published,
    body: body.join("\n").trim(),
  };
}
const articles = readdirSync(resolve(site, "articles"))
  .filter((name) => name.endsWith(".md"))
  .sort()
  .map((name) => {
    const info = articleFile(resolve(site, "articles", name));
    const words =
      info.body
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .match(/\b[\w]+(?:[-’'][\w]+)*\b/g)?.length || 0;
    if (words < 600 || words > 1000)
      throw Error(name + " contains " + words + " words. Expected 600–1000.");
    const path = "/blog/" + name.replace(/^\d+-/, "").replace(/\.md$/, "") + "/";
    return {
      ...info,
      words,
      path,
      cover: articleCover(path),
    };
  });
if (articles.length < 11) throw Error("Expected at least eleven blog posts.");
let updates = [];
try {
  updates = execFileSync("git", ["log", "-12", "--format=%h%x09%cs%x09%s"], {
    cwd: root,
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"));
} catch {
  /* Git metadata may be unavailable in some hosted builds. */
}
if (
  process.env.VERCEL_GIT_COMMIT_MESSAGE &&
  (!updates.length || updates[0][0] !== revision.slice(0, 7))
) {
  updates.unshift([
    revision.slice(0, 7),
    "",
    process.env.VERCEL_GIT_COMMIT_MESSAGE.split("\n")[0],
  ]);
}
const navs = [
  ["/", "Home"],
  ["/docs/", "Documentation"],
  ["/blog/", "Blog"],
  ["/about/", "About"],
  ["/contact/", "Contact"],
];
const logo =
  '<a class="brand" href="/"><img src="/logo.svg" alt="" width="37" height="37">IndexTrack</a>';
const button = (href, label, outline = false) =>
  '<a class="button' +
  (outline ? " outline" : "") +
  '" href="' +
  escape(href) +
  '">' +
  escape(label) +
  "</a>";
function header(path) {
  return (
    '<header class="site-header"><div class="wrap header-inner">' +
    logo +
    '<nav class="nav" aria-label="Main navigation">' +
    navs
      .map(
        ([link, label]) =>
          '<a href="' +
          link +
          '"' +
          (path === link || (link !== "/" && path.startsWith(link))
            ? ' class="active" aria-current="page"'
            : "") +
          ">" +
          label +
          "</a>",
      )
      .join("") +
    button("/download/", "Download") +
    "</nav></div></header>"
  );
}
function footer() {
  return (
    '<footer class="footer"><div class="wrap"><div class="footer-grid"><div>' +
    logo +
    '<p>Local-first indexing monitoring for Google Search Console. Your website data stays under your control.</p></div><div><h3>Resources</h3><a href="/download/">Download</a><a href="/docs/">Installation &amp; documentation</a><a href="/blog/">Blog</a><a href="/updates/">Project updates</a><a href="' +
    repo +
    '">GitHub repository</a></div><div><h3>Project</h3><a href="/about/">About</a><a href="/contact/">Contact us</a><a href="/privacy/">Privacy policy</a><a href="/dmca/">DMCA</a></div></div><div class="footer-bottom"><span>IndexTrack is an independent project. Google Search Console is a Google service.</span><span>Source revision <a href="' +
    repo +
    "/commit/" +
    escape(revision) +
    '">' +
    escape(revision.slice(0, 8)) +
    "</a></span></div></div></footer>"
  );
}
function layout(path, title, description, content) {
  const seo = pageMetadata(path, title, description);
  const article = articles.find((item) => item.path === path);
  const socialImage = article?.cover
    ? domain + article.cover.src
    : domain + "/social-preview.png";
  const socialAlt = article?.cover
    ? article.cover.alt
    : "IndexTrack local Search Console indexing monitor preview";
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escape(seo.title) +
    '</title><meta name="description" content="' +
    escape(seo.description) +
    '"><meta name="robots" content="index,follow,max-image-preview:large' +
    '"><link rel="canonical" href="' +
    domain +
    path +
    '"><meta property="og:type" content="' +
    (article ? "article" : "website") +
    '"><meta property="og:title" content="' +
    escape(seo.title) +
    '"><meta property="og:description" content="' +
    escape(seo.description) +
    '"><meta property="og:url" content="' +
    domain +
    path +
    '"><meta property="og:site_name" content="IndexTrack"><meta property="og:locale" content="en_US"><meta property="og:image" content="' +
    socialImage +
    '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' +
    escape(socialAlt) +
    '"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' +
    escape(seo.title) +
    '"><meta name="twitter:description" content="' +
    escape(seo.description) +
    '"><meta name="twitter:image" content="' +
    socialImage +
    '">' +
    (article?.published
      ? '<meta property="article:published_time" content="' +
        article.published +
        '">'
      : "") +
    '<script type="application/ld+json">' +
    structuredData(domain, repo, path, title, seo.description, article) +
    '</script><link rel="icon" href="/logo.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head><body>' +
    header(path) +
    '<main id="content">' +
    content +
    "</main>" +
    footer() +
    "</body></html>"
  );
}
function write(path, title, desc, content) {
  const file = resolve(out, path.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, layout(path, title, desc, content));
  routes.push(path);
}
function pageHead(title, desc, blog = false) {
  return (
    '<section class="page-head"><div class="wrap"><div class="breadcrumbs"><a href="/">Home</a> / ' +
    (blog ? '<a href="/blog/">Blog</a> / ' : "") +
    escape(title) +
    "</div><h1>" +
    escape(title) +
    '</h1><p class="lead">' +
    escape(desc) +
    "</p></div></section>"
  );
}
function prosePage(
  path,
  title,
  desc,
  body,
  extra = "",
  related = "",
  railExtra = "",
) {
  const { html, headingList } = markdown(body);
  if (/<p>#{1,3} /.test(html)) {
    throw Error("Raw markdown heading found inside <p> on " + path);
  }
  const rail =
    '<aside class="rail"><div class="rail-section"><strong>On this page</strong>' +
    headingList
      .map(([id, name]) => '<a href="#' + id + '">' + escape(name) + "</a>")
      .join("") +
    "</div>" +
    railExtra +
    '<div class="rail-section"><a class="rail-cta" href="/download/">Download IndexTrack →</a></div></aside>';
  write(
    path,
    title,
    desc,
    pageHead(title, desc, path.startsWith("/blog/")) +
      '<div class="wrap content-layout"><article class="article">' +
      extra +
      html +
      related +
      "</article>" +
      rail +
      "</div>",
  );
}
const postCard = (post, index) =>
  '<article class="post-card">' +
  (post.cover
    ? '<a class="post-cover-wrap" href="' +
      post.path +
      '"><img class="post-cover" src="' +
      post.cover.src +
      '" alt="' +
      escape(post.cover.alt) +
      '" width="1200" height="675" loading="lazy" decoding="async"><span class="post-cat-badge">' +
      escape(post.category) +
      "</span></a>"
    : '<div class="post-top"><span class="post-icon" aria-hidden="true">' +
      ["↗", "✓", "≡", "⌕"][index % 4] +
      "</span>" +
      escape(post.category) +
      "</div>") +
  '<div class="post-content"><span class="reading">' +
  Math.ceil(post.words / 200) +
  ' min read</span><h2><a href="' +
  post.path +
  '">' +
  escape(post.title) +
  "</a></h2><p>" +
  escape(post.description) +
  '</p><a class="read-link" href="' +
  post.path +
  '">Read article →</a></div></article>';
const miniPostCard = (item, index) =>
  '<a class="mini-post-card" href="' +
  item.path +
  '">' +
  (item.cover
    ? '<img class="mini-post-thumb" src="' +
      item.cover.src +
      '" alt="' +
      escape(item.cover.alt) +
      '" width="600" height="338" loading="lazy" decoding="async">'
    : '<div class="mini-post-badge b' +
      ((index % 3) + 1) +
      '">' +
      escape(item.category) +
      "</div>") +
  '<div class="mini-post-body"><span class="reading">' +
  escape(item.category) +
  " · " +
  Math.ceil(item.words / 200) +
  " min read</span><strong>" +
  escape(item.title) +
  "</strong></div></a>";
const demo =
  '<div class="dash" aria-label="Illustrative dashboard preview using fictional data"><div class="dash-top"><span>IndexTrack workspace</span><span class="local">● Local demo</span></div><div class="dash-body"><div class="dash-title">Index coverage overview</div><div class="metric-grid"><div class="metric"><strong>248</strong>Discovered URLs</div><div class="metric"><strong>186</strong>Indexed</div><div class="metric"><strong>42</strong>Needs review</div></div><div class="graph" aria-hidden="true">' +
  Array.from(
    { length: 10 },
    (_, i) => '<div class="bar b' + (i + 1) + '"></div>',
  ).join("") +
  '</div><div class="graph-caption"><span>Inspection history</span><span>Last 10 snapshots</span></div><table class="dash-table"><thead><tr><th>URL</th><th>Recorded status</th></tr></thead><tbody><tr><td>https://studio.example/</td><td class="green">● Indexed</td></tr><tr><td>https://studio.example/guides/</td><td class="green">● Indexed</td></tr><tr><td>https://studio.example/news/</td><td class="amber">● Uninspected</td></tr></tbody></table><p class="fine">Illustrative data · No account connected</p></div></div>';
write(
  "/",
  "Google Search Console Indexing Monitor",
  "Download IndexTrack, a local-first Windows dashboard for tracking Google Search Console URL inspections, sitemaps and indexing history.",
  '<section class="hero"><div class="wrap hero-grid"><div><div class="eyebrow">Local-first SEO monitoring</div><h1>Google Search Console <span>indexing monitor</span></h1><p class="lead">Track Google indexing status across your verified properties with IndexTrack. Inspect URLs in bulk, discover XML sitemaps and retain indexing history on your own computer.</p><div class="actions">' +
    button("/download/", "Download IndexTrack ↓") +
    button("/docs/", "Installation guide", true) +
    '</div><p class="fine">Windows source package · Your Google Cloud credentials · No hosted account required</p></div>' +
    demo +
    "</div></section>" +
    '<section class="section"><div class="wrap"><div class="section-heading"><h2>Monitor Google indexing status across your websites</h2><p>Turn individual URL inspections into a structured workspace for all your authorized sites. Review <a href="/blog/read-url-inspection-results/">Google URL Inspection results</a> and understand recorded indexing, crawl and canonical signals.</p></div><div class="grid">' +
    [
      [
        "↗",
        "Property monitoring",
        "Connect Search Console and see properties your account can access. Keep separate inventories for each property.",
      ],
      [
        "✓",
        "URL inspection history",
        "Queue inspections, see recorded coverage information, canonical details and changes over time.",
      ],
      [
        "≡",
        "Sitemap discovery",
        "Discover URLs from submitted and common sitemaps, or import a list of URLs for review.",
      ],
      [
        "⌕",
        "Focused investigation",
        "Filter by property, URL type and indexing status, then inspect priority pages.",
      ],
      [
        "◷",
        "Local job queue",
        "Use persistent jobs and schedules while IndexTrack is running on your computer.",
      ],
      [
        "↓",
        "Portable data",
        "Export a URL CSV or create a local database snapshot for your own reporting and backups.",
      ],
    ]
      .map(
        ([symbol, title, desc]) =>
          '<div class="card"><div class="icon" aria-hidden="true">' +
          symbol +
          "</div><h3>" +
          title +
          "</h3><p>" +
          desc +
          "</p></div>",
      )
      .join("") +
    "</div></div></section>" +
    '<section class="section alt"><div class="wrap split"><div><h2>Privacy-focused Search Console monitoring</h2><p class="lead">IndexTrack connects from your local application to Google using OAuth. The distribution website serves documentation and source downloads.</p><p><a href="/blog/google-oauth-privacy/">Learn how Google OAuth and local data storage work</a> · <a href="/privacy/">Privacy policy</a></p></div><ul class="check-list"><li>OAuth tokens encrypted in your local workspace</li><li>Search Console results and history in local SQLite</li><li>No IndexTrack cloud account, analytics or hosted database</li><li>Read-only Google authorization by default</li><li>Source and issue tracker available on GitHub</li></ul></div></section>' +
    '<section class="section"><div class="wrap"><div class="section-heading"><h2>Get started in three steps</h2><p>Try the demo first, then connect your own verified properties when you are ready.</p></div><div class="steps"><div class="step"><h3>Download and extract</h3><p>Get the latest source ZIP from GitHub and install the documented Python and Node.js prerequisites.</p></div><div class="step"><h3>Run local setup</h3><p>Run setup.bat and start.bat to open the fictional demo workspace in your browser.</p></div><div class="step"><h3>Connect Search Console</h3><p>Follow the Google Cloud setup guide, enter your local credentials and authorize read-only access.</p></div></div>' +
    button("/docs/", "View complete setup instructions") +
    "</div></section>" +
    '<section class="section alt"><div class="wrap"><div class="section-heading"><h2>Learn indexing best practices</h2><p>Practical guides for installing IndexTrack, diagnosing indexing findings and managing a private SEO workflow.</p></div><div class="grid">' +
    articles.slice(0, 3).map(postCard).join("") +
    '</div><p><a href="/blog/">Explore all ' +
    articles.length +
    " articles →</a></p></div></section>" +
    '<section class="section"><div class="wrap callout"><div><h2>Your next indexing baseline starts here.</h2><p>Use the free-to-download source package and the installation walkthrough.</p></div>' +
    button("/download/", "Get IndexTrack ↓") +
    "</div></section>",
);

for (const page of [
  "download",
  "docs",
  "about",
  "contact",
  "privacy",
  "dmca",
]) {
  const { title, description, body } = articleFile(resolve(site, page + ".md"));
  const extra =
    page === "download"
      ? '<div class="download-banner">' +
        button(zip, "Download latest source ZIP ↓") +
        button(repo, "View GitHub", true) +
        '</div><p class="reading">Latest deployment revision: <a href="' +
        repo +
        "/commit/" +
        escape(revision) +
        '">' +
        escape(revision.slice(0, 8)) +
        '</a>. The ZIP follows the repository’s main branch. View <a href="/updates/">project updates</a>.</p>'
      : "";
  prosePage("/" + page + "/", title, description, body, extra);
}
write(
  "/blog/",
  "Google indexing and Search Console guides",
  "Guides to Google Search Console indexing monitoring, local setup, sitemap audits and privacy-conscious SEO workflows.",
  pageHead(
    "Google indexing and Search Console guides",
    "Practical articles on Search Console, indexing investigations and a local-first monitoring workflow.",
  ) +
    '<div class="wrap blog-grid">' +
    articles.map(postCard).join("") +
    "</div>",
);
const sortedRecent = [...articles].sort((a, b) => {
  const d = (b.published || "").localeCompare(a.published || "");
  return d !== 0 ? d : b.path.localeCompare(a.path);
});
for (const post of articles) {
  const related = relatedArticles(post, articles);
  const relatedSet = new Set([post.path, ...related.map((r) => r.path)]);
  const recent = sortedRecent
    .filter((item) => !relatedSet.has(item.path))
    .slice(0, 3);
  const railRecent = sortedRecent
    .filter((item) => item.path !== post.path)
    .slice(0, 3);
  const coverCreditHtml = post.cover?.credit
    ? '<figcaption class="cover-credit">Photo by <a href="' +
      escape(post.cover.credit.sourceUrl) +
      '" rel="noopener noreferrer">' +
      escape(post.cover.credit.author) +
      "</a> via " +
      escape(post.cover.credit.source) +
      ' (<a href="' +
      escape(post.cover.credit.licenseUrl) +
      '" rel="noopener noreferrer">' +
      escape(post.cover.credit.license) +
      "</a>)</figcaption>"
    : "";
  const coverHtml = post.cover
    ? '<figure class="article-cover"><img src="' +
      post.cover.src +
      '" alt="' +
      escape(post.cover.alt) +
      '" width="1200" height="675" loading="eager" decoding="async">' +
      coverCreditHtml +
      "</figure>"
    : "";
  const metaHtml =
    '<p class="reading reading-meta"><a href="/about/">IndexTrack project</a> · ' +
    (post.published
      ? '<time datetime="' +
        post.published +
        '">' +
        new Date(post.published + "T12:00:00Z").toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          timeZone: "UTC",
        }) +
        "</time> · "
      : "") +
    '<span class="meta-pill">' +
    escape(post.category) +
    "</span> · " +
    post.words +
    " words · " +
    Math.ceil(post.words / 200) +
    " min read</p>" +
    coverHtml;
  const bottomHtml =
    (related.length
      ? '<section class="related-articles"><h2>Related guides</h2><div class="mini-post-grid">' +
        related.map(miniPostCard).join("") +
        "</div></section>"
      : "") +
    (recent.length
      ? '<section class="recent-articles"><h2>Recent articles</h2><div class="mini-post-grid">' +
        recent.map(miniPostCard).join("") +
        "</div></section>"
      : "") +
    '<p class="article-footer-links"><a href="/blog/">← Browse all ' +
    articles.length +
    ' articles</a> · <a href="/docs/">Complete IndexTrack guide</a> · <a href="/download/">Download IndexTrack</a></p>';
  const railExtra = railRecent.length
    ? '<div class="rail-section"><strong>Recent articles</strong>' +
      railRecent
        .map(
          (item) =>
            '<a href="' + item.path + '">' + escape(item.title) + "</a>",
        )
        .join("") +
      "</div>"
    : "";
  prosePage(
    post.path,
    post.title,
    post.description,
    post.body,
    metaHtml,
    bottomHtml,
    railExtra,
  );
}
write(
  "/updates/",
  "Project updates",
  "See the source revision and recent changes for IndexTrack, built automatically from the public GitHub repository.",
  pageHead(
    "Project updates",
    "The website is rebuilt from the IndexTrack main branch. Follow application fixes and documentation changes through the source history.",
  ) +
    '<div class="wrap content-layout"><article class="article"><h2>Current source revision</h2><p><a href="' +
    repo +
    "/commit/" +
    escape(revision) +
    '">' +
    escape(revision.slice(0, 8)) +
    '</a> is the revision associated with this website build.</p><div class="download-banner">' +
    button(zip, "Download latest source ZIP ↓") +
    button(repo + "/commits/main/", "Full commit history", true) +
    "</div><h2>Recent changes</h2>" +
    (updates.length
      ? "<ul>" +
        updates
          .map(
            ([hash, date, subject]) =>
              "<li><strong>" +
              escape(subject) +
              '</strong><br><span class="reading">' +
              escape(date) +
              ' · <a href="' +
              repo +
              "/commit/" +
              escape(hash) +
              '">' +
              escape(hash) +
              "</a></span></li>",
          )
          .join("") +
        "</ul>"
      : "<p>Recent changes are available in the full GitHub commit history.</p>") +
    '<h2>Documentation and technical source</h2><p>When updating your local installation, review the <a href="' +
    repo +
    '#readme">current repository README</a> and the <a href="/docs/#upgrade-indextrack">upgrade instructions</a>. The ZIP link follows the main branch, while the displayed revision identifies the current website build.</p></article><aside class="rail"><strong>Project links</strong><a href="/docs/">Documentation</a><a href="/download/">Download</a><a href="' +
    repoIssues +
    '">Issues and suggestions</a></aside></div>',
);

for (const asset of ["logo.svg", "style.css"])
  copyFileSync(resolve(site, asset), resolve(out, asset));
cpSync(resolve(site, "public"), out, { recursive: true });
writeFileSync(
  resolve(out, "robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: " + domain + "/sitemap.xml\n",
);
writeFileSync(
  resolve(out, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    routes
      .map((path) => "<url><loc>" + domain + path + "</loc></url>")
      .join("") +
    "</urlset>\n",
);
console.log(
  "Built " +
    routes.length +
    " pages and " +
    articles.length +
    " verified-length articles from revision " +
    revision.slice(0, 8) +
    ".",
);
