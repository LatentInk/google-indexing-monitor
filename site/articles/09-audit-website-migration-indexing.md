# Monitor indexing before and after a website migration with IndexTrack
Create a pre-migration baseline, inspect key URLs after rollout, and use recorded Search Console evidence to guide follow-up.
Technical SEO
Published: 2026-12-22

A website migration can change many signals at once. URLs may move, redirects can be introduced, the sitemap can be rebuilt, and search engines may need time to process the changes. A reliable monitoring procedure gives the team a way to understand what was observed before the migration and what has changed afterward. IndexTrack provides a local workspace for Search Console URL inspections and their history. While it cannot establish whether every migration implementation detail is correct, it can support evidence-based follow-up on selected addresses when Google's recorded information becomes available.

## Plan the scope of the baseline

Begin before the rollout by identifying the Search Console properties that describe the affected site. A domain or protocol change may involve more than one property. Verify that the Google account authorized to IndexTrack already has the necessary access. List the important sections of the existing website and include URLs whose search visibility matters most. Consider representative examples of content templates, major category landing pages, and any special paths such as documentation or location directories. This baseline should reflect the aspects of the migration that the team intends to assess.

## Build the old URL inventory

Run sitemap discovery in the appropriate property and import additional old URLs from a migration mapping or existing report. IndexTrack keeps discovered and imported entries associated with the selected property. Inspect a representative group before the change and save a dated report or database snapshot. Review the last crawl date, recorded status and available canonical values for the most important pages. Retain the underlying mapping between old and expected new URLs outside the dashboard if necessary. This makes it easier to compare a later observation with the team's intended implementation.

## Use URL groups for practical checks

Migrations can involve more URLs than a team can inspect within a short time. Separate the candidates into groups reflecting different technical behavior. One group may contain pages with direct redirects, another may contain URLs that retain their original address, and a third may contain newly consolidated sections. Choose well-understood pages for each group. IndexTrack's URL type and text filters can help select relevant entries, while manual URL imports let you add addresses from specific migration cases. A smaller representative set is useful for identifying patterns across templates.

## Inspect the new inventory after launch

After the migration, synchronize properties, discover the current sitemaps and import the destination URLs needed for comparison. If an old property still applies, maintain its records separately from new property records. Inspect the important new addresses through the relevant property. Google's information reflects its recorded version and may not yet include the latest changes. Examine coverage, crawl timestamps, Google-selected canonical and page fetch fields when available. Preserve the date of these observations. A recorded result can evolve as Google discovers and processes the updated site.

## Investigate canonical changes carefully

One common migration scenario involves old and new versions of similar content. Suppose a page at studio.example/old-guide has moved to studio.example/guides/new-guide. The implementation may redirect the old URL and declare the destination as canonical. If Google's recorded canonical information still points elsewhere, review the actual redirect chain, canonical declarations, sitemap entries and internal links. The recorded crawl date can help indicate whether Google has observed the updated version. Use the result as evidence to guide a live technical investigation and plan a later recheck.

## Distinguish current errors from unresolved observations

An IndexTrack request may fail because the account does not have access to a newly created property, the project quota is exhausted or a temporary network issue occurred. Check the job error and resolve the relevant operational issue. A failed API call gives no new inspection status. When a valid result is available, compare it with the baseline and the migration mapping. Unexpected recorded results may be normal for recently changed URLs or may indicate a real configuration gap. Apply your understanding of the migration's expected outcomes before deciding.

## Follow a scheduled review cadence

Plan a small series of rechecks for priority URLs after launch. The appropriate interval depends on publishing volume, technical risk and available Google's API capacity. Avoid filling the queue with repeated checks that are unlikely to provide new evidence. Use the stale and uninspected filters, and review the previous history in the details view. If the local app is used for schedules, keep the server running during planned operations. Track unresolved high-priority cases separately and identify the specific follow-up action each one requires.

## Communicate the evidence

A helpful migration summary states the date of each batch, the property, and which URLs were selected. Include representative recorded changes, and separate results for old and new URLs where relevant. Explain that the counts are based on inspected workspace records. Use a CSV export for reporting, removing URLs and data that are unrelated to the recipient. Google's [site move documentation](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) provides broader migration practices. Review technical implementation and Search Console reports alongside the stored IndexTrack observations.

## Maintain the record after launch

Once the migration stabilizes, revisit the baseline, review whether high-priority discrepancies have been resolved and agree on a normal inspection cadence. Retain a protected snapshot or relevant exports for future comparison. A record of observed indexing changes can be helpful the next time the site changes templates or URL structures. Set up the workspace with the [IndexTrack installation guide](/docs/), authorize appropriate properties and plan monitoring before implementation begins. That preparation gives the team a clearer picture of what it observed across the transition.
