const metadata = {
  "/": [
    "Google Search Console Indexing Monitor",
    "Monitor Google Search Console indexing across verified websites with IndexTrack. Inspect URLs in bulk, discover sitemaps, and keep inspection history on your PC.",
  ],
  "/download/": [
    "Download IndexTrack for Windows – Indexing Monitor",
    "Download the latest IndexTrack source for Windows. Install the local Search Console indexing dashboard, try its demo, and monitor your verified properties.",
  ],
  "/docs/": [
    "IndexTrack Installation & Search Console Setup",
    "Follow the complete Windows installation guide for IndexTrack: download, configure Google OAuth, discover sitemaps, inspect URLs and back up your indexing data.",
  ],
  "/about/": [
    "About the Local Search Console Indexing Monitor",
    "Learn how IndexTrack brings URL inspections, sitemap discovery and indexing history into a local-first Google Search Console workspace with user-controlled data.",
  ],
  "/contact/": [
    "IndexTrack Support, Feedback & Bug Reports",
    "Get help with IndexTrack installation or indexing monitoring, suggest improvements, report technical problems, or contact the project through its GitHub repository.",
  ],
  "/privacy/": [
    "Privacy Policy – Local Search Console Monitoring",
    "Read how IndexTrack handles Google OAuth, Search Console records, local encrypted tokens, backups and website hosting. Understand your privacy and data controls.",
  ],
  "/dmca/": [
    "DMCA & Copyright Reporting Policy",
    "Find IndexTrack’s contact and reporting routes for copyright or attribution concerns about the website, documentation, or source code hosted on GitHub.",
  ],
  "/blog/": [
    "Google Indexing & Search Console Guides",
    "Explore practical Google Search Console guides on URL inspection, sitemap discovery, indexing issues, monitoring verified properties, API quotas and local SEO data.",
  ],
  "/updates/": [
    "IndexTrack Updates & Source Revision History",
    "Follow the latest IndexTrack application fixes, documentation updates and public source revision. Download the current code and review GitHub commit history.",
  ],
  "/blog/what-is-indextrack/": [
    "What Is IndexTrack? Google Indexing Monitor Guide",
    "Understand IndexTrack’s local Google Search Console indexing workspace. Learn how to discover URLs, record inspections, prioritize pages and track changes over time.",
  ],
  "/blog/install-indextrack-windows/": [
    "Install IndexTrack on Windows: Search Console Setup",
    "Install IndexTrack on Windows with Python and Node.js, explore the fictional demo, configure Google OAuth and connect your verified Search Console properties.",
  ],
  "/blog/indexing-monitoring-for-portfolio-sites/": [
    "Monitor Multiple Search Console Properties",
    "Build a repeatable indexing workflow across multiple Search Console properties. Prioritize URLs, compare inspection records, manage quotas and report findings.",
  ],
  "/blog/sitemap-discovery-and-indexing/": [
    "XML Sitemap Discovery & URL Indexing Inventory",
    "Learn how to discover nested XML sitemaps, import URL lists, build an indexing inventory and select pages for Google Search Console inspections using IndexTrack.",
  ],
  "/blog/read-url-inspection-results/": [
    "How to Read Google URL Inspection Results",
    "Understand Google URL Inspection results, including coverage, crawl dates, canonical URLs and API errors. Use IndexTrack history for informed indexing decisions.",
  ],
  "/blog/google-oauth-privacy/": [
    "Google Search Console OAuth & Data Privacy",
    "Configure a Google OAuth client for IndexTrack, protect local encrypted tokens, choose appropriate Search Console permission scopes and revoke access when needed.",
  ],
  "/blog/plan-inspections-with-api-quotas/": [
    "Google URL Inspection API Quotas & Bulk Checks",
    "Plan bulk Google URL inspections around per-site and project quotas. Use IndexTrack queues, rate limits, retries and prioritized URL batches effectively.",
  ],
  "/blog/local-seo-data-backups/": [
    "Back Up and Export IndexTrack SEO Data",
    "Protect local Search Console inspection history with IndexTrack CSV exports and database snapshots. Restore workspaces and manage credentials and retention.",
  ],
  "/blog/audit-website-migration-indexing/": [
    "Monitor Google Indexing During Website Migrations",
    "Create an indexing baseline before a website migration, inspect priority URLs after launch, review Google canonical signals and preserve evidence with IndexTrack.",
  ],
  "/blog/monitor-new-content-and-manual-review/": [
    "Track Indexing of New Content in Search Console",
    "Build a publishing-to-indexing workflow with IndexTrack. Discover new URLs, inspect priority content, document manual review and plan meaningful recrawl checks.",
  ],
  "/blog/indexing-monitoring-agency-workflows/": [
    "SEO Agency Indexing Monitoring Workflow",
    "Organize client Search Console properties with IndexTrack. Choose inspection priorities, create focused SEO reports and protect confidential indexing records.",
  ],
};

export function pageMetadata(path, title, description) {
  const [seoTitle, seoDescription] = metadata[path] || [title, description];
  return { title: seoTitle + " | IndexTrack", description: seoDescription };
}

const links = {
  "what-is-indextrack": [
    "install-indextrack-windows",
    "read-url-inspection-results",
    "indexing-monitoring-for-portfolio-sites",
  ],
  "install-indextrack-windows": [
    "google-oauth-privacy",
    "what-is-indextrack",
    "local-seo-data-backups",
  ],
  "indexing-monitoring-for-portfolio-sites": [
    "plan-inspections-with-api-quotas",
    "sitemap-discovery-and-indexing",
    "indexing-monitoring-agency-workflows",
  ],
  "sitemap-discovery-and-indexing": [
    "read-url-inspection-results",
    "monitor-new-content-and-manual-review",
    "plan-inspections-with-api-quotas",
  ],
  "read-url-inspection-results": [
    "sitemap-discovery-and-indexing",
    "monitor-new-content-and-manual-review",
    "audit-website-migration-indexing",
  ],
  "google-oauth-privacy": [
    "install-indextrack-windows",
    "local-seo-data-backups",
    "indexing-monitoring-agency-workflows",
  ],
  "plan-inspections-with-api-quotas": [
    "indexing-monitoring-for-portfolio-sites",
    "monitor-new-content-and-manual-review",
    "read-url-inspection-results",
  ],
  "local-seo-data-backups": [
    "google-oauth-privacy",
    "install-indextrack-windows",
    "indexing-monitoring-agency-workflows",
  ],
  "audit-website-migration-indexing": [
    "read-url-inspection-results",
    "sitemap-discovery-and-indexing",
    "plan-inspections-with-api-quotas",
  ],
  "monitor-new-content-and-manual-review": [
    "sitemap-discovery-and-indexing",
    "read-url-inspection-results",
    "plan-inspections-with-api-quotas",
  ],
  "indexing-monitoring-agency-workflows": [
    "indexing-monitoring-for-portfolio-sites",
    "local-seo-data-backups",
    "audit-website-migration-indexing",
  ],
};

export function relatedArticles(post, articles) {
  const key = post.path.split("/")[2];
  return (links[key] || [])
    .map((slug) => articles.find((item) => item.path === "/blog/" + slug + "/"))
    .filter(Boolean);
}

export function structuredData(
  domain,
  repo,
  path,
  title,
  description,
  article,
) {
  const organization = {
    "@type": "Organization",
    "@id": domain + "/#organization",
    name: "IndexTrack",
    url: domain + "/",
    logo: domain + "/logo.svg",
    sameAs: [repo],
  };
  const website = {
    "@type": "WebSite",
    "@id": domain + "/#website",
    name: "IndexTrack",
    url: domain + "/",
    inLanguage: "en",
    publisher: { "@id": organization["@id"] },
  };
  const webpage = {
    "@type": path === "/blog/" ? "CollectionPage" : "WebPage",
    "@id": domain + path + "#webpage",
    url: domain + path,
    name: title,
    description,
    isPartOf: { "@id": website["@id"] },
    inLanguage: "en",
  };
  const graph = [organization, website, webpage];
  if (path !== "/") {
    const items = [
      { "@type": "ListItem", position: 1, name: "Home", item: domain + "/" },
    ];
    if (article)
      items.push({
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: domain + "/blog/",
      });
    items.push({
      "@type": "ListItem",
      position: items.length + 1,
      name: title,
      item: domain + path,
    });
    const breadcrumb = {
      "@type": "BreadcrumbList",
      "@id": domain + path + "#breadcrumb",
      itemListElement: items,
    };
    webpage.breadcrumb = { "@id": breadcrumb["@id"] };
    graph.push(breadcrumb);
  }
  if (path === "/" || path === "/download/") {
    const software = {
      "@type": "SoftwareApplication",
      "@id": domain + "/#software",
      name: "IndexTrack",
      description:
        "Local Google Search Console URL inspection and indexing monitoring dashboard.",
      url: domain + "/",
      downloadUrl: repo + "/archive/refs/heads/main.zip",
      operatingSystem: "Windows 10 or 11",
      applicationCategory: "BusinessApplication",
      offers: {
        "@type": "Offer",
        price: 0,
        priceCurrency: "USD",
        url: domain + "/download/",
      },
      publisher: { "@id": organization["@id"] },
    };
    webpage.mainEntity = { "@id": software["@id"] };
    graph.push(software);
  }
  if (article) {
    const blogPosting = {
      "@type": "BlogPosting",
      "@id": domain + path + "#article",
      headline: title,
      description,
      mainEntityOfPage: { "@id": webpage["@id"] },
      author: { "@id": organization["@id"] },
      publisher: { "@id": organization["@id"] },
      wordCount: article.words,
      inLanguage: "en",
      ...(article.published ? { datePublished: article.published } : {}),
    };
    webpage.mainEntity = { "@id": blogPosting["@id"] };
    graph.push(blogPosting);
  }
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replaceAll("<", "\\u003c");
}
