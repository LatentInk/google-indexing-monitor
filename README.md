# Google Indexing Monitor

Distributed as **IndexTrack** through the [official download and documentation website](https://indextrack.vercel.app). The website is a static build; monitoring runs locally and the downloadable source archive is hosted on GitHub.

A local Search Console workspace for discovered URLs, recorded inspections, sitemap discovery, and manual indexing review. The dashboard counts records in the workspace. A URL discovered in a sitemap still needs an inspection to establish its recorded status.

## Start on Windows

1. Install Python 3.11+ and Node.js 22.12+ and make them available on PATH.
2. Run `setup.bat`. It creates the Python environment, installs dependencies, builds the frontend, and applies database migrations.
3. Run `start.bat`. It opens [the dashboard](http://localhost:8000) after startup. Keep the terminal open while using background jobs or schedules.

The default demo workspace contains 50 fictional properties. `data/demo.sqlite3` and `data/live.sqlite3` are separate. Switching workspaces requires changing `APP_MODE` and restarting.

## Connect a Google account

1. Enable the **Google Search Console API** in a [Google Cloud project](https://console.cloud.google.com/).
2. Configure Google Auth Platform branding and audience. For an External app in Testing, add your Google account as a test user. Testing authorizations for these scopes typically expire after seven days.
3. Create an OAuth client of type **Web application**. Add `http://localhost:8000/api/oauth/callback` as an authorized redirect URI. Open the dashboard using `localhost`, which must match `APP_ORIGIN`.
4. Set `APP_MODE=live` in `.env`. Fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Generate a key and copy it into `TOKEN_KEY`:

   ```powershell
   .venv\Scripts\python.exe -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```

5. Restart the backend, open **Settings**, and choose **Connect Google account**. The initial consent requests read-only access. Use **Enable sitemap write access** when you want to submit sitemaps from the dashboard.

The backend uses authorization code + PKCE, offline refresh, and encrypted token storage. Back up the encryption key separately. Keep `.env` and SQLite backups private. Disconnect clears the locally stored grant and disables access to previously synced properties. To revoke the grant at Google, use your Google Account's third-party connections.

[Google authorization guide](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing) · [URL Inspection API](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect) · [Sitemap submission API](https://developers.google.com/webmaster-tools/v1/sitemaps/submit)

## Discover and inspect

- Open a property and select **Discover URLs**. The job refreshes submitted sitemaps, tries common public sitemap names, and recursively parses sitemap indexes. The Sitemaps view can run discovery against specific sources. Fetches are scoped to the selected property and limited to public IPs, standard ports, five redirect attempts, eight nesting levels, 250 files, and 16 MiB per XML file.
- **Import URLs** accepts newline-separated URLs or a CSV with a `url` column (a headerless first column also works). Each property keeps its own URL records so overlapping authorized properties retain distinct inspection contexts.
- **Inspect URLs** queues the property's inventory. The URL table also supports selection, uninspected, not indexed, and stale batches. The API reports Google's stored inspection data. Failed API calls have an Error status, and available prior inspection details remain visible.
- The queue shows persisted progress. Cancel stops future work and an in-flight request may finish. Resume retries remaining and failed items. An interrupted process resumes queued work on restart, with a possible repeat of the request that was in flight.
- Google documents 600/minute and 2,000/day per site and 15,000/minute and 10 million/day per project. The app counts outbound attempts, including retries, in rolling local windows. Set lower limits if other software shares the project. [Google usage limits](https://developers.google.com/webmaster-tools/limits)
- **Manual indexing review** opens Search Console and records the date you mark as manually requested. Sitemap submission is a separate Google API operation.

## Data and operation

FastAPI serves the Vite build and same-origin API. SQLAlchemy uses SQLite WAL and Alembic migrations. The single background worker persists queues and quota reservations in SQLite. Schedules show the most recent successful run and the next planned run. Individual job outcomes appear in Inspection Queue. Date displays use the chosen timezone. The history chart groups events by UTC day.

Settings supports URL CSV export and a consistent SQLite snapshot. To restore, stop the server and restore the snapshot into a clean data directory under the corresponding workspace filename. Keep the original encryption key for live backups. Zero retention keeps inspection history indefinitely.

For a VPS or AWS host, build the frontend and run a single FastAPI process on a private listener behind a TLS reverse proxy. Forward the public Host header, set `APP_ORIGIN` to the public HTTPS origin, register its OAuth callback, and configure a strong `ACCESS_KEY` for HTTP Basic authentication (username `monitor`). Use a persistent local volume for `DATA_DIR`. This deployment model is single-user and single-instance. Keep proxy access logs from recording OAuth callback query strings. The worker and storage layers can be separated for a future multi-instance deployment.

## Verification

```powershell
.venv\Scripts\python.exe -m pytest
npm.cmd run build --prefix frontend
```

Tests use temporary databases and mocked Google requests.


## Repository layout

| Path | Responsibility |
| --- | --- |
| frontend/src/main.tsx | React dashboard, navigation, filters, URL details, settings and API client |
| frontend/src/ui.tsx | Reusable buttons, tables, badges and pagination |
| backend/app/main.py | FastAPI routes, OAuth callbacks, request protection, exports and application lifecycle |
| backend/app/db.py | SQLAlchemy models, SQLite configuration and persistent settings |
| backend/app/google.py | Google OAuth, encrypted token handling, refresh, property synchronization and response classification |
| backend/app/discovery.py | URL import, property validation, public sitemap fetching and recursive XML parsing |
| backend/app/url_types.py | URL type classification from sitemap names, paths and query parameters |
| backend/app/jobs.py | Persistent inspection jobs, retries, quota reservations, cancellation and schedules |
| backend/migrations | Version-controlled Alembic schema and data migrations |
| backend/tests | Mocked API tests and isolated database tests |

## How the application works

1. FastAPI applies migrations at startup and starts a single background worker.
2. Google consent exchanges an authorization code for tokens on the backend. Tokens are encrypted with the externally configured TOKEN_KEY.
3. Property synchronization reads the Sites API. Available properties can be inspected. Unverified properties remain visible with unavailable access.
4. Discovery reads submitted and public sitemaps and saves deduplicated URLs for each property. Manual imports enter the same inventory.
5. Each inspection job snapshots its matching URLs when queued. Run discovery before queuing inspection to include newly discovered pages.
6. The worker reserves quota before sending a request and saves both the latest result and a historical inspection record. Retryable failures use backoff and jitter.
7. The dashboard reads persisted state through the same-origin API and periodically refreshes property and queue information.

The frontend supports 10, 25 or 50 properties per page. Background refresh preserves table pagination.

## URL type filters

All URLs and property dashboards support URL type, property, text and indexing-status filters. Named sitemap sources provide the strongest classification evidence. Recognized paths and query parameters provide additional hints. Types include posts, pages, tags, categories, products, authors, services, homepages and custom sitemap types. Ambiguous URLs appear as Other. The classification migration updates pre-existing inventory records. URL structure is heuristic evidence and may differ from the content management system's actual content type.

## API overview

The dashboard calls routes under /api. Property synchronization uses /sync. Inventory reads and details use /pages. Imports and discovery use /properties/{id}/import and /properties/{id}/discover. Inspection operations use /inspect and /jobs. Sitemap management uses /sitemaps/{id}. Manual review uses /reviews, while recorded inspections use /history. Settings, API health, CSV export and database snapshots use /settings, /health, /export and /backup.

Mutating requests require an Origin matching APP_ORIGIN and the X-Monitor header set to 1. OAuth callback processing validates the temporary state cookie and PKCE verifier. The application is intended for one trusted user.

## Development and updates

Install dependencies with setup.bat. After changing frontend source, run the frontend build and refresh the browser. After changing Python code, restart the backend. Use one server process for each database.

Run tests in demo mode so local live authorization does not affect test expectations.

~~~powershell
$env:APP_MODE = "demo"
.venv\Scripts\python.exe -m pytest -q
Remove-Item Env:APP_MODE
npm.cmd run build --prefix frontend
~~~

Generate a migration when changing SQLAlchemy models.

~~~powershell
.venv\Scripts\python.exe -m alembic -c backend/alembic.ini revision --autogenerate -m "describe change"
.venv\Scripts\python.exe -m alembic -c backend/alembic.ini upgrade head
~~~

Review generated migration code before applying it. Back up live data before migrations.

## Troubleshooting

- A disabled Google connection button means the backend has not loaded a valid Client ID, Client Secret and Fernet encryption key. Restart after editing .env.
- An OAuth redirect mismatch requires an exact match between APP_ORIGIN, the registered callback and the browser hostname.
- A Partial discovery job means one or more sitemap fetches failed or a discovery limit was reached. Inspect the source errors in Sitemaps. An HTML response can be a website page, redirect destination or protection challenge.
- Queued jobs wait behind older work in the single worker. Quota waits and retries can defer inspections. Resume retries pending and failed items.
- A queued inspection with zero URLs completes without inspections. Discover or import URLs first and queue a new batch.
- Search Console supplies stored inspection information. Successful inspection does not guarantee indexing. For ordinary pages, use Search Console's manual Request indexing action and record the follow-up in Manual review.

## Repository privacy

The repository includes application source, migrations, tests, dependency manifests and a blank environment template. Configure credentials locally after cloning. Runtime data lives in the ignored data directory. Ignore rules also cover environment variants, database snapshots, private keys, common credential files and generated exports. Review staged changes before every future push, especially when adding screenshots, logs or sample datasets.

## Distribution website and automatic deployments

The [IndexTrack website](https://indextrack.vercel.app) is built from the main branch on Vercel. Changes to the application, documentation, or site source trigger a new production build. The download always points to the public main branch ZIP. The [project updates page](https://indextrack.vercel.app/updates/) identifies the deployed source revision and links to GitHub history.

Website source is in `site/`. Run `npm run build` at the repository root to generate and validate the static pages in `dist/`. The site build does not start the Python application or access any local workspace records. When application behavior changes, update the appropriate installation documentation and articles in the same commit.
