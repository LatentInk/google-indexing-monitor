# How to build an indexing inventory with XML sitemaps and IndexTrack
Use sitemap discovery and URL imports to identify candidate pages, handle nested sitemap indexes and plan meaningful Google inspections.
Sitemap discovery
Published: 2026-12-22

A sitemap records URLs that a website owner wants search engines to discover. Its structure is especially helpful for monitoring when a site contains many kinds of pages or publishes frequently. IndexTrack uses submitted sitemaps and publicly accessible sitemap files to create a local URL inventory. That inventory gives you a controlled way to decide which pages to inspect through the Google Search Console API. Starting from sitemap data makes the process easier to reproduce than collecting unrelated URLs from the browser, while still leaving room for intentional manual additions.

## Understand the relationship between sitemaps and indexing

An XML sitemap can provide location and optional metadata for pages that a site publishes. Google may process that information as part of its discovery process, and Search Console can report submitted sitemaps. Including a page in a sitemap does not establish its index status. A page could have been added recently, removed from the index or treated as a duplicate. IndexTrack keeps discovered records and inspection observations as separate pieces of information. You can therefore build a complete inventory, then inspect pages according to their priority and current recorded state.

## Begin with the correct property

Open the property whose URLs you want to collect. The domain or URL-prefix selection matters because IndexTrack validates imported and discovered URLs against the selected property. A domain property may include several subdomains, but a URL-prefix property has a narrower boundary. If your site has separate documentation and marketing hosts, check which property describes the intended group. Synchronizing your properties through the authorized Google account helps ensure that your inventory is associated with a property that can support a valid inspection.

## Use discovery in the dashboard

Select Discover URLs on the property dashboard or open the Sitemaps view to examine individual sources. The app refreshes submitted sitemap information and attempts common public sitemap locations. It follows nested sitemap indexes within configured safety limits. Review the discovered count and any partial or failed job outcomes. An error may occur because a website returns HTML instead of XML, restricts automated requests, redirects outside an allowed boundary or has exceeded a discovery limit. Recording source-level errors helps you distinguish discovery gaps from indexing observations later.

## Handle sitemap indexes and URL groups

Larger sites often use an index file that refers to several sitemap files. A catalog may separate products and categories. A publisher may maintain archives or news files. IndexTrack reads nested indexes and can use named sitemap sources as evidence for URL type classification. Review the resulting groups in the URL table to assess whether the classifications are appropriate. Some URL structures are ambiguous or shared by several content types, so check the underlying source and purpose of the page when a filter places a URL in an unexpected group.

## Add URLs that your sitemap misses

There are legitimate cases where a monitored URL is not present in the sitemap. You might be investigating a legacy path after a migration, reviewing a small set of manually created landing pages or comparing redirected addresses. Use the import function for newline-separated complete URLs or a CSV with a url column. Select the correct property first and review the added, duplicate and rejected counts after import. For a clean baseline maintain a record of why you added particular candidates, especially when they differ from the site's intended canonical URL set.

## Work through a fictional example

Assume a site has a sitemap index referencing guides.xml, products.xml and categories.xml. It contains five hundred published URLs, but the team also has forty older addresses from a migration checklist. Start with sitemap discovery and evaluate whether all expected files were processed. Then import the older migration candidates into the appropriate property if they are within its boundaries. Filter the resulting inventory by URL type and select a manageable set of guides and categories. Inspect those URLs, preserving their recorded status and details for the next migration review.

## Inspect selectively after discovery

When a discovery job finishes, newly added entries are uninspected. Choose the uninspected filter to target them or use selections to inspect an important subset. Google imposes usage limits on URL Inspection requests, so allocate your inspection capacity where the result can guide an action. Results may include crawl and indexing information, Google canonical selection, and other fields according to Google's response. An error does not settle the question of whether a page is indexed. Check its details, property access and quota before retrying it.

## Keep sitemap submission decisions separate

IndexTrack can read sitemap information using the initial read-only Google authorization. Submitting a sitemap through the application requires enabling the optional write scope. If you have changed a sitemap location or created a necessary new file, review its accessibility and validity before deciding to submit it. [Google's sitemap and crawling documentation](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview) explains the role of sitemaps. Submission helps communicate discovery information, while indexing still depends on Google's processes and signals.

## Refresh the inventory regularly

A sitemap changes as a website publishes or reorganizes pages. Set a discovery cadence that matches the site's publishing schedule, and run the local application during that period if you configure a schedule. Review new records, compare the result with your expected page groups and inspect priority additions. Export a local CSV when you need to compare inventories across reporting periods. The workflow becomes most valuable when discovery, inspection and investigation are treated as linked activities. The [IndexTrack documentation](/docs/#discover-or-import-urls) provides the specific controls and setup instructions.
