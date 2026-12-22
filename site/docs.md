# Installation and documentation
Everything you need to install IndexTrack on Windows, authorize Search Console, inspect URLs, configure jobs and manage your own data.
Documentation

## Before you begin

IndexTrack is a single-user local application. Its backend serves a React dashboard to your browser at http://localhost:8000. The Windows launcher binds to 127.0.0.1. Use a private folder, preferably outside shared cloud storage. You will need Windows, Python 3.11+, Node.js 22.12+, npm, and a connection for installing dependencies. Live inspections require a Google account with appropriate permissions on the target Search Console properties.

## Download and install

1. Install [Python](https://www.python.org/downloads/) and enable Add Python to PATH during installation. Install [Node.js](https://nodejs.org/en/download) version 22.12 or newer.
2. Download the [latest source ZIP](https://github.com/LatentInk/google-indexing-monitor/archive/refs/heads/main.zip) and extract it to a normal writable folder. Alternatively, clone the [repository](https://github.com/LatentInk/google-indexing-monitor) using Git.
3. Open the extracted folder in File Explorer and double-click setup.bat. It creates a Python virtual environment, installs the backend and frontend dependencies, builds the interface, and initializes the database.
4. Wait for setup to complete. Run start.bat and keep its terminal open.
5. The app opens http://localhost:8000. If needed, enter that address manually.

For a terminal-based installation in the project folder, use:

~~~powershell
python --version
node --version
npm --version
.\setup.bat
.\start.bat
~~~

## Try demo mode

The provided .env.example sets APP_MODE=demo. Setup copies it to .env if none exists. The initial demo contains 50 fictional properties with reserved .example domain names and simulated inspection data. Use demo mode to explore search, filters, property dashboards, queue operations and settings safely. Demo and live workspaces use distinct database files. Stop the server before switching modes.

## Connect your Google account

For a live workspace, create OAuth credentials in a Google Cloud project you control. The same Google account may use several Search Console properties. A project belongs to your Google account, and API quotas are subject to Google's limits.

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create or select a project intended for IndexTrack.
2. In APIs & Services, enable the Google Search Console API.
3. Open Google Auth Platform, configure the Branding details and choose the appropriate audience. For an external app left in Testing, add the Google account you will authorize under Test users. Testing grants can expire after seven days for these scopes.
4. Create an OAuth client of type Web application. Add http://localhost:8000/api/oauth/callback as an authorized redirect URI. The app's exact browser origin is http://localhost:8000. Do not substitute 127.0.0.1 in the OAuth redirect unless you intentionally configure the entire origin consistently.
5. Copy the client ID and client secret into the .env file on your computer. Generate a unique local token encryption key using the command below. Keep it private and save a protected backup.
6. Change APP_MODE to live. Restart the application. In Settings, click Connect Google account, select the account and grant the requested read-only Search Console access.

~~~powershell
.\.venv\Scripts\python.exe -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
~~~

Your local .env should follow this structure. Replace the placeholders privately rather than including quotation marks with the values.

~~~text
APP_MODE=live
APP_ORIGIN=http://localhost:8000
GOOGLE_CLIENT_ID=YOUR_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_CLIENT_SECRET
TOKEN_KEY=YOUR_GENERATED_FERNET_KEY
~~~

Read-only permission is sufficient for property sync and URL Inspection. Enable sitemap write access in Settings only if you need sitemap submission. Google may enforce test user, organization or consent requirements. See [Google's authorization guide](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing).

## Synchronize properties

Refresh properties to obtain the list available to the authorized account. Domain and URL-prefix properties are kept distinct. Check the permission level if a property is unavailable. Select a property to view its recorded counts, inventory, controls and filters. The displayed numbers reflect stored workspace records, so an empty workspace needs URL discovery or import.

## Discover or import URLs

Use Discover URLs to refresh submitted sitemaps, try common sitemap locations and parse nested sitemap indexes. Discovery is limited to URLs within the selected property and public network addresses. Its limits include five redirects, eight nesting levels, 250 files and 16 MiB per XML file. Use the Sitemaps view to examine partial results and select sources to discover again.

You can also import a newline-separated list of complete URLs or a CSV containing a url column (a headerless first column works). Select the matching property first. Duplicates are handled within the property, and rejected entries fall outside the property or fail validation.

## Inspect and interpret URLs

Choose Inspect URLs to queue a property inventory or use the table's selection, uninspected, not indexed or stale filters to inspect targeted subsets. Google returns stored index information. Review status, last crawl, coverage state, robots state, canonical selection, referring URLs and sitemaps when these fields are available.

Indexed means the recorded Google inspection returned an indexed result. Coverage and excluded statuses need context. Uninspected means your workspace has no recorded inspection. Error means the API request failed, so consult prior results if present and retry when appropriate. Search Console's [URL Inspection API](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect) reports Google's indexed version. It does not perform a live crawl.

Keep manual indexing review records in the dashboard. Open the corresponding Google Search Console page, decide whether a manual request is useful, and mark the request date after taking that action. Sitemap submission is separate and requires write authorization. See [Google's recrawl guide](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).

## Queues, schedules and API quotas

View the Inspection Queue to monitor persisted progress. Cancel stops future items while an in-flight request may finish. Resume retries pending or failed items. Jobs survive restart, with a possible repeat of an interrupted request. Schedules need the local server running.

Configure suitable rate limits and monitor usage. Google documents a per-site URL inspection quota of 2,000 per day and 600 per minute, along with project limits. The app counts outbound attempts, including retries, in rolling local windows. Set lower caps if other workloads use your project and respect quota delays. [Google API usage limits](https://developers.google.com/webmaster-tools/limits).

## Reports, retention and backups

Settings contains CSV export and database snapshot options. CSV contains URL records for reporting. A snapshot preserves workspace state, including locally encrypted Google credentials. Protect the files and the encryption key separately. The default retention value of zero keeps inspection history indefinitely. Choose another supported retention value if you want historical records to expire.

To restore a snapshot, stop the app, back up the existing data directory, and restore the intended snapshot to a clean data directory as live.sqlite3 or demo.sqlite3. Retain the original token key for the live database. Never restore a database from an unknown sender.

## Upgrade IndexTrack

Stop the application and make a verified backup first. If you cloned with Git, run git pull in the project folder, then setup.bat and start.bat. If you downloaded a ZIP, extract the new main source into a separate folder, copy your private .env and protected data directory to the new installation, and run setup.bat before starting it. Review the [commit history](https://github.com/LatentInk/google-indexing-monitor/commits/main/) before updating. The public website rebuilds from the repository when its production branch changes.

## Disconnect and remove data

Use Disconnect in Settings to clear the stored Google grant and deactivate live properties. Disconnecting retains workspace records. For a complete Google-side revocation, remove the app in your [Google Account connections](https://myaccount.google.com/connections). To remove local data, stop the server, delete the live and demo data files and any exports or backups you no longer need, and remove private .env credentials if uninstalling. Keep a backup only if you intend to restore the workspace.

## Troubleshooting

- Setup stops at missing Python or npm. Install the supported versions, reopen the terminal, check PATH and rerun setup.
- Credentials button is disabled. Confirm APP_MODE=live, valid client credentials and a Fernet TOKEN_KEY, then restart.
- OAuth redirect mismatch. Compare the localhost browser URL, APP_ORIGIN and OAuth callback URI exactly.
- Access blocked in testing. Confirm the selected account is an authorized test user and your Google Cloud project has Search Console API enabled.
- Sitemap partial or failed. Review source-level detail, access restrictions, redirects and property scope. Import URLs manually when discovery is unsuitable.
- Quota errors. Let the quota window recover and resume the job with smaller limits.
- The browser will not connect. Keep start.bat open, check port 8000 for a conflicting process and restart after resolving it.

For additional technical and development details, consult the [README](https://github.com/LatentInk/google-indexing-monitor#readme). Share only sanitized diagnostic information on the [GitHub issue tracker](https://github.com/LatentInk/google-indexing-monitor/issues).
