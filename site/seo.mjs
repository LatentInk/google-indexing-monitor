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
  "/blog/product-demos-in-30-seconds-reels-for-online-sellers/": [
    "Product Demos in 30 Seconds: Reels for Online Sellers",
    "Plan, film and batch simple 30-second product demo reels that show real value, build buyer trust and drive inquiries for online sellers.",
  ],
  "/blog/weekly-content-system-for-people-with-no-time/": [
    "A Weekly Content System for People Who Have No Time",
    "Build a repeatable weekly social media workflow using content pillars, quick drafting, voice editing and scheduled engagement in under two hours.",
  ],
  "/blog/posting-across-time-zones/": [
    "Posting Across Time Zones: Reach Customers When They're Online",
    "Plan a regional social media calendar and schedule posts for each audience's active hours while keeping room for timely replies and updates.",
  ],
  "/blog/turn-your-expertise-into-swipeable-lessons/": [
    "Turn Your Expertise Into Swipeable Lessons",
    "Turn client questions and everyday know-how into clear Instagram carousels with simple slide structure, consistent visuals and practical captions.",
  ],
  "/blog/using-linkedin-carousels-beyond-the-resume/": [
    "Beyond the Resume: Using LinkedIn Carousels to Show What You Can Do",
    "Use practical LinkedIn carousels to show how you think, highlight real projects and build credibility with recruiters and peers.",
  ],
  "/blog/reusing-product-information-on-instagram/": [
    "From Listing to Post: Reusing Product Information on Instagram",
    "Repurpose product listings into focused Instagram posts by highlighting one clear benefit per post, keeping pricing accurate and balancing sales with tips.",
  ],
  "/blog/using-short-video-to-promote-your-next-event/": [
    "Filling the Room: Using Short Video to Promote Your Next Event",
    "Promote workshops, launches and meetups with a phased short-video timeline covering speaker intros, venue clips, captions and post-event highlights.",
  ],
  "/blog/running-a-community-page-without-burning-out/": [
    "Running a Community Page: Keeping Members Engaged Without Burning Out",
    "Keep a community page active with rotating content pillars, member contributions, clear moderation rules and sustainable routines.",
  ],
  "/blog/planning-ahead-for-seasonal-peaks/": [
    "Planning Ahead for Seasonal Peaks: A Content Calendar That Runs Itself",
    "Map key dates early, plan phased seasonal campaigns, batch content ahead of time and prepare operations so your calendar runs smoothly during peaks.",
  ],
  "/blog/hiring-in-a-crowded-market-linkedin-carousels/": [
    "Hiring in a Crowded Market: Showing Candidates What It's Like to Work With You",
    "Attract stronger job candidates with honest LinkedIn carousels covering day-to-day work, team introductions, hiring stages and clear role details.",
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
  "product-demos-in-30-seconds-reels-for-online-sellers": [
    "using-short-video-to-promote-your-next-event",
    "reusing-product-information-on-instagram",
    "weekly-content-system-for-people-with-no-time",
  ],
  "weekly-content-system-for-people-with-no-time": [
    "posting-across-time-zones",
    "planning-ahead-for-seasonal-peaks",
    "running-a-community-page-without-burning-out",
  ],
  "posting-across-time-zones": [
    "planning-ahead-for-seasonal-peaks",
    "weekly-content-system-for-people-with-no-time",
    "running-a-community-page-without-burning-out",
  ],
  "turn-your-expertise-into-swipeable-lessons": [
    "using-linkedin-carousels-beyond-the-resume",
    "reusing-product-information-on-instagram",
    "weekly-content-system-for-people-with-no-time",
  ],
  "using-linkedin-carousels-beyond-the-resume": [
    "hiring-in-a-crowded-market-linkedin-carousels",
    "turn-your-expertise-into-swipeable-lessons",
    "weekly-content-system-for-people-with-no-time",
  ],
  "reusing-product-information-on-instagram": [
    "product-demos-in-30-seconds-reels-for-online-sellers",
    "turn-your-expertise-into-swipeable-lessons",
    "planning-ahead-for-seasonal-peaks",
  ],
  "using-short-video-to-promote-your-next-event": [
    "product-demos-in-30-seconds-reels-for-online-sellers",
    "running-a-community-page-without-burning-out",
    "planning-ahead-for-seasonal-peaks",
  ],
  "running-a-community-page-without-burning-out": [
    "weekly-content-system-for-people-with-no-time",
    "using-short-video-to-promote-your-next-event",
    "posting-across-time-zones",
  ],
  "planning-ahead-for-seasonal-peaks": [
    "posting-across-time-zones",
    "weekly-content-system-for-people-with-no-time",
    "reusing-product-information-on-instagram",
  ],
  "hiring-in-a-crowded-market-linkedin-carousels": [
    "using-linkedin-carousels-beyond-the-resume",
    "turn-your-expertise-into-swipeable-lessons",
    "running-a-community-page-without-burning-out",
  ],
};

const covers = {
  "product-demos-in-30-seconds-reels-for-online-sellers": [
    "/covers/product-demos-in-30-seconds-reels-for-online-sellers.jpg",
    "Creator filming a 30-second product demo reel on a smartphone",
    {
      author: "Jakob Owens",
      source: "Wikimedia Commons (Unsplash)",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Filming_essentials_(Unsplash).jpg",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    },
  ],
  "weekly-content-system-for-people-with-no-time": [
    "/covers/weekly-content-system-for-people-with-no-time.jpg",
    "Organized desk with planner notebook, laptop and coffee for weekly content planning",
    {
      author: "Freddy Castro",
      source: "Wikimedia Commons (Unsplash)",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Coffee,_notebooks_and_pen_(Unsplash).jpg",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    },
  ],
  "posting-across-time-zones": [
    "/covers/posting-across-time-zones.jpg",
    "World map and laptop representing scheduling social media posts across time zones",
    {
      author: "calflier001",
      source: "Wikimedia Commons",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:WORLD_MAP_AND_TIME_ZONE_CLOCKS_AT_DON_MUENG_AIRPORT_BANGKOK_THAILAND_JAN_2013_(8511892193).jpg",
      license: "CC BY-SA 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    },
  ],
  "turn-your-expertise-into-swipeable-lessons": [
    "/covers/turn-your-expertise-into-swipeable-lessons.jpg",
    "Designer planning educational carousel slides on a tablet workspace",
  ],
  "using-linkedin-carousels-beyond-the-resume": [
    "/covers/using-linkedin-carousels-beyond-the-resume.jpg",
    "Modern desk setup with laptop for building professional LinkedIn carousels",
    {
      author: "Aleksi Tappura",
      source: "Wikimedia Commons (Unsplash)",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Laptop_on_a_desk_(Unsplash).jpg",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    },
  ],
  "reusing-product-information-on-instagram": [
    "/covers/reusing-product-information-on-instagram.jpg",
    "Clean flat-lay product photography setup for repurposing listings on Instagram",
  ],
  "using-short-video-to-promote-your-next-event": [
    "/covers/using-short-video-to-promote-your-next-event.jpg",
    "Speaker presenting to an engaged audience at a live event",
    {
      author: "Web Summit",
      source: "Wikimedia Commons",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:DWS2012Thur-16_(8097033817).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
  ],
  "running-a-community-page-without-burning-out": [
    "/covers/running-a-community-page-without-burning-out.jpg",
    "Group of people collaborating and smiling in a community workspace",
  ],
  "planning-ahead-for-seasonal-peaks": [
    "/covers/planning-ahead-for-seasonal-peaks.jpg",
    "Marketing calendar and planning notes arranged on a desk for seasonal campaigns",
    {
      author: "William Iven",
      source: "Wikimedia Commons (Unsplash)",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:William_Iven_2015-02-11_(Unsplash).jpg",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    },
  ],
  "hiring-in-a-crowded-market-linkedin-carousels": [
    "/covers/hiring-in-a-crowded-market-linkedin-carousels.jpg",
    "Team members having a friendly hiring conversation in a modern office",
    {
      author: "Andriatriv",
      source: "Wikimedia Commons",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Employer_Matchmaking_at_Tech_Elevator.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
  ],
};

export function articleCover(path) {
  const key = path.split("/")[2];
  const entry = covers[key];
  return entry ? { src: entry[0], alt: entry[1], credit: entry[2] || null } : null;
}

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
      ...(article.cover ? { image: domain + article.cover.src } : {}),
    };
    webpage.mainEntity = { "@id": blogPosting["@id"] };
    graph.push(blogPosting);
  }
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replaceAll("<", "\\u003c");
}
