# About IndexTrack
An independent, local-first tool for reviewing Search Console indexing data with transparent source code.
Project

## Why IndexTrack exists

Search Console provides the information Google makes available about indexing. Managing a growing portfolio of properties can require repeated checks, a clear inventory and a way to keep previous inspection results together. IndexTrack is designed to put that operational workflow into a local dashboard.

The project connects Google Search Console to a local, persistent workspace. Discover URLs, inspect them through Google's supported API, retain recorded results, review changes and export the records you need. Each property has its own inventory, so pages can be organized according to the Search Console property under which they were inspected.

## What the application does

- Synchronize the Search Console properties available to your authorized Google account.
- Discover submitted and common sitemap sources and import URL lists.
- Queue and record URL Inspection API requests, outcomes and history.
- Support manual indexing review, schedules, CSV exports and database backups.

The application reports Google-provided recorded inspection information. It cannot promise indexing, ranking or immediate recrawling. Google Search Console remains the authoritative interface for Google services and property permissions.

## Built for independent operation

IndexTrack's default deployment runs on a computer with the service bound to localhost. The public website supplies source downloads and documentation. Google OAuth is configured with the user's own credentials, with read-only access requested initially. The local database and token encryption key are the user's responsibility.

## Development and updates

The [GitHub repository](https://github.com/LatentInk/google-indexing-monitor) contains the application code, website source, changelog history and setup instructions. Contributions and constructive feedback can be discussed through GitHub. The public website is built from the main branch and displays the deployed source revision.

IndexTrack is independent of Google and Vercel. References to those services describe the APIs or hosting involved. All product names belong to their respective owners.

## Get involved

Download the source, review the [documentation](/docs/), and share a reproducible issue or suggestion through [Contact us](/contact/). Please use fictional examples or sanitized details when discussing your indexing data.
