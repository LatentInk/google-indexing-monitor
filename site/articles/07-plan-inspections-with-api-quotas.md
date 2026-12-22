# Plan bulk URL inspections around Google Search Console API quotas
Learn how per-site inspection limits, local queues, retries and priority batches influence a sustainable monitoring schedule.
API and automation
Published: 2026-12-22

A large URL inventory can make bulk inspection tempting. After discovering thousands of pages, a site owner may want an immediate status record for every address. Google Search Console's URL Inspection API has usage limits, however, and a useful monitoring process must balance capacity against the value of each request. IndexTrack includes a persistent inspection queue and configurable local rate limits to support that process. With thoughtful selections and a schedule suited to your sites, you can preserve useful coverage without overloading the available inspection capacity.

## Understand which quotas matter

Google publishes per-site and per-project inspection limits in its [Search Console API usage limits](https://developers.google.com/webmaster-tools/limits). At the time of writing, the documented site limits are 2,000 URL inspection queries per day and 600 per minute. Project limits also apply. These limits are distinct from other Search Console resources, and Google can update them. Check the current documentation and your own project's usage tools. When different monitoring applications share a project or when users inspect overlapping properties, consider their consumption of the available quota as well.

## Establish a manageable inventory

Discover URLs from the property's sitemaps or import a carefully selected list. A site with several thousand URLs can organize inspections around content group, publication date, importance or known technical changes. IndexTrack's table filters and selections can help isolate the relevant candidates. In a new workspace, uninspected pages are available for a first baseline, while older recorded observations can be rechecked according to their freshness and importance. Inventory size gives a sense of the potential workload, but inspection priorities determine which requests are worth making now.

## Estimate your workload

Imagine a property with 4,500 URLs after discovery. You might select 300 high-priority pages and 200 recent publications for the first day. Another batch can cover selected categories or the next group of uninspected pages. If the property receives regular new content, reserve room for those additions and for retry attempts. A simple planning estimate can divide the intended inspection count by your chosen daily cap. Leave extra capacity for retries and any other system using the project. This approach creates a realistic baseline rather than an unfinished oversized batch.

## Use the local worker deliberately

When you create an inspection job, IndexTrack captures the selected candidate URLs in a queue. The local worker reserves quota before sending outbound requests and records progress in SQLite. The queue persists across local service restarts. Use the Inspection Queue to follow the number of completed, failed and pending items. Cancelling stops future work, with an in-flight call potentially completing. Resume requeues pending or failed work. When scheduling several properties, review the queue so an earlier workload does not cause unexpected delays for a higher-priority investigation.

## Allow for failed requests and retries

An outbound attempt can count toward quota even if the request needs another attempt later. Network errors, access failures and temporary service conditions can interrupt a batch. IndexTrack counts outbound attempts in its local quota windows and supports retry handling for suitable cases. Check the actual error before repeating work. For example, an expired authorization calls for reconnecting the account, while a quota response may require waiting for capacity to recover. Addressing a systematic error early can prevent a large pending job from encountering the same problem repeatedly.

## Choose lower limits when necessary

IndexTrack's settings allow you to select lower rate limits than the API's published maximums. This may be useful when multiple tools use a shared Google Cloud project or when your workflow needs capacity for independent investigations. Choose a conservative starting point, observe the queue and compare your usage with Google Cloud where appropriate. Local accounting records requests made by the local application. It cannot observe every request from a different tool or device, so the configuration should reflect the broader usage environment that you control.

## Schedule according to site changes

A monitoring cadence depends on how much new content appears and how valuable fresh inspection records are. A frequently updated publisher may schedule new URL inspection work daily, while a stable business website may prefer a less frequent baseline. During a technical migration, temporarily focus on selected important routes and compare their histories. IndexTrack's schedules run as part of the local service, so the computer and application must be available when a scheduled operation is due. Review the most recent run and next planned run in Settings.

## Evaluate usefulness after each batch

Clear progress metrics should lead to the review of actual inspection details. Look at unexpected recorded status changes, coverage details and canonical findings on the pages that matter. Separate current errors from valid observations, and consider when a recheck would provide new evidence. An inspection provides Google's stored information rather than a custom live crawl. Use an appropriate live review where needed and avoid repeated short-interval checks simply because a quota remains. A small batch may yield a useful technical finding with far fewer requests than a complete inventory scan.

## Build a sustainable plan

Start with a property you understand, establish a candidate list, choose a daily cap that leaves room for other work, and inspect a representative group. Record how long the batch takes and whether any errors require attention. Adjust your future selections based on the findings, and use the [IndexTrack documentation](/docs/#queues-schedules-and-api-quotas) to configure the queue and schedule settings. When your portfolio expands, repeat this planning process per property and remain mindful of shared project limits. The goal is timely, useful evidence with predictable resource consumption.
