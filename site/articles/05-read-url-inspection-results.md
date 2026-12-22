# How to read Google URL Inspection results without misinterpreting indexing status
Learn to interpret recorded coverage, crawl, canonical and error information in the IndexTrack workspace.
Inspection analysis
Published: 2026-12-22

An indexing dashboard is useful when its numbers lead to informed decisions. URL Inspection information can contain several signals, and interpreting one field in isolation may lead to unnecessary work. IndexTrack records the data returned by the Google Search Console URL Inspection API for a specific URL under an authorized property. The application displays current recorded status, associated details and earlier observations. Understanding what these records represent helps you identify meaningful issues and choose the next step, especially when a website has recently published or changed content.

## Start with the exact inspection context

Before comparing two URLs, confirm which property the request used and whether the URL itself matches the intended address. A domain property and a URL-prefix property can have overlapping scope. A trailing slash, protocol change or query parameter can also produce a different URL. IndexTrack preserves property-specific records. When investigating a result, open the affected property's URL table and inspect the exact address you intend to analyze. This makes your conclusions more reproducible and helps you follow the same URL through later checks.

## What the recorded status represents

Statuses in IndexTrack summarize Google's returned inspection information or the current state of the local record. An Indexed result reflects a recorded API response that indicates the URL was indexed. Not indexed and Excluded indicate other recorded states that need more context. Uninspected means the local inventory has no result for the URL yet. Error indicates the inspection request encountered a problem. These categories support triage. The detailed coverage state and other returned fields give more context, and the previous recorded outcome can help when the latest request fails.

## Inspect coverage and crawl information

Open the URL details drawer and look at the coverage description, last crawl time and available page fetch information. Coverage can help identify why Google recorded a particular result. Last crawl time places the observation in context. For example, a page may have been corrected yesterday, while Google last crawled its stored version much earlier. Avoid drawing a direct conclusion about that correction until suitable evidence is available. Use the date of the inspection and the date of the crawl as two distinct timestamps in your investigation.

## Compare canonical signals

Canonical information is helpful when a site contains duplicate or similar pages. A page may declare a preferred canonical address, while Google can select a different canonical based on its available signals. IndexTrack displays declared and Google-selected canonical values when Google provides them. If they differ, examine the wider context. Check whether internal links, sitemap entries, redirects and canonical declarations consistently represent the intended address. A mismatch on a deliberately consolidated duplicate may be expected. A mismatch affecting a unique, important landing page deserves a closer examination.

## Evaluate robots and fetch details

Robots and fetch information can indicate whether Google encountered crawling restrictions or another problem with its recorded version. These signals should prompt a check of the relevant website configuration. For example, a recent deployment may have introduced a blocking rule, while a restricted page may be operating as intended. Inspect the live site's response and relevant instructions using the appropriate tools. The [URL Inspection API reference](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect) explains the available response structure and clarifies its relationship to Google's indexed version.

## Work with API errors

When an inspection job records an error, read its message before making conclusions. A token may have expired, a property may no longer be accessible, or Google may have returned a quota or temporary service error. IndexTrack can preserve prior inspection details when a later call fails. Check connectivity, authorized account and rate limit settings, then resume the job when reasonable. Repeatedly submitting the same failing URL without addressing the underlying issue can consume additional quota and obscure the useful distinction between a request failure and Google's indexing information.

## Use a controlled before and after comparison

Consider an important page on a fictional site that previously returned a recorded canonical mismatch. The website owner updates the canonical declaration, internal links and sitemap entry to consistently point to the intended page. Record the changes, retain the previous observation and schedule a recheck when practical. Compare the returned canonical and crawl time after the next inspection. If the result changes, record that observation. If it has not changed, investigate with Search Console and the live website before repeating additional fixes without evidence.

## Manage manual indexing review responsibly

When a page has a specific recorded issue that you have addressed, you may want to review it in Search Console and consider its manual recrawl option. IndexTrack includes a manual review workflow that opens the relevant Search Console page and records the date of your manual request. The application does not perform ordinary URL indexing requests automatically. Google's [recrawl documentation](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) explains the manual workflow and limitations. Use the record to track follow-up actions and review the next inspection in light of the change.

## Create an evidence-based monitoring habit

After each batch, focus on URLs for which the new observation leads to an actionable question. Review canonical disagreements on important pages, investigate unexpected fetch information and retry temporary failures when appropriate. Treat uninspected records as a separate queue. Preserve enough history for meaningful comparisons, and choose a retention period suitable for your monitoring needs. Start with the [IndexTrack documentation](/docs/#inspect-and-interpret-urls) if you need the instructions for opening results and creating inspection jobs. The useful outcome is a clearer record of what Google reported and how the team responded.
