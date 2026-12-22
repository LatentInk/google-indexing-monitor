# How to install IndexTrack on Windows and connect Google Search Console
A step-by-step walkthrough from downloading the source package to exploring demo mode and authorizing your own indexing workspace.
Installation
Published: 2026-12-22

Installing a local search monitoring application is straightforward when the pieces are configured in the right order. IndexTrack includes a Python backend, a React frontend and a local SQLite database. The Windows scripts prepare those components and start a service that your browser can open. You will also need a Google Cloud OAuth client if you intend to inspect your own Search Console properties. This guide describes a practical installation that begins with the demo and moves to the live workspace only after the local setup works.

## Prepare your computer

Start by installing Python version 3.11 or newer and Node.js version 22.12 or newer. The official [Python downloads page](https://www.python.org/downloads/) and [Node.js download page](https://nodejs.org/en/download) offer installers. During Python installation, select the option to make Python available on PATH if offered. Open a fresh terminal after installing the tools, and run python --version, node --version and npm --version. If the commands return version numbers, the installation script should be able to find them. If one fails, resolve the PATH or installation issue before continuing.

## Download and extract the source

Visit the [IndexTrack download page](/download/) and select the latest source ZIP. It is an archive of the published GitHub main branch. Extract the entire archive into a private writable folder, keeping the backend and frontend directories together. You can also clone the repository with Git if you prefer to pull updates later. Choose a location that is not automatically shared with other people. When you configure live monitoring, the local folder will contain credentials and database files, so its operating system permissions and backup settings matter.

## Run the installation scripts

In File Explorer, open the extracted project folder and run setup.bat. The script creates a Python virtual environment, installs backend Python packages, installs the frontend packages, builds the dashboard and applies database migrations. Dependency installation requires internet access and can take time on a new computer. Read the output and wait for the setup completion message. Then run start.bat, which starts the service listening on the local loopback address and opens http://localhost:8000. Keep its terminal running while using the application. Closing the terminal stops the local service and background worker.

## Explore the fictional demo first

The initial configuration selects demo mode, where IndexTrack has a sample workspace with fictional properties and simulated inspection records. Open a property dashboard and examine the URL table. Try a type or status filter and explore the job queue, history and settings. This is a good opportunity to become familiar with how stored status and discovery interact. The demo and live databases are separate, so your live workspace will begin without demo records. Restart the service whenever you change the APP_MODE setting in the environment file.

## Configure your Google Cloud project

To connect a real account, open the [Google Cloud Console](https://console.cloud.google.com/). Create or select a project under your own account and enable the Google Search Console API. In Google Auth Platform configure the application information, audience and test users as appropriate. Create a Web application OAuth client with the exact authorized redirect URI http://localhost:8000/api/oauth/callback. The local app origin must match. If the OAuth configuration is in Testing, include the account that will grant access. Google can require additional authorization steps or impose grant expiration depending on the application state.

## Set up your private environment

Stop IndexTrack. Open the .env file created during setup using a text editor. Change APP_MODE from demo to live and keep APP_ORIGIN at http://localhost:8000. Add the OAuth client ID and secret from your own Google Cloud project. Generate a unique Fernet key by running the command documented in the [complete installation guide](/docs/#connect-your-google-account). Put its output into TOKEN_KEY. Store those values privately. Keep a protected backup of the encryption key because it is needed to decrypt locally stored Google tokens when restoring your workspace.

## Authorize Search Console

Restart the local app with start.bat and open Settings. Select Connect Google account and sign into the account that has the properties you intend to inspect. Read the permission request and approve it if it matches your intended access. The initial authorization is read-only. After the app returns to its dashboard, synchronize the property list if necessary and open a property. If a property is missing, check the account and its access level in Search Console. The dashboard uses the current authorized account and cannot grant access to additional websites.

## Test with a small inspection

Select a known property and import a few complete URLs that are within its scope, or use sitemap discovery to establish a list. Choose a small batch and inspect the selected URLs. Look at the queue to confirm that requests finish, and examine an individual result to check the returned status and available details. This is a sensible time to review the rate limits and adjust them to fit your own usage. If a request fails, read its error and investigate the authorized property, API configuration or quota before starting a larger job.

## Maintain your installation

When updating IndexTrack, stop the service and preserve a private backup of the live database and environment configuration. Download the current version into a separate folder or update a Git clone, then run setup.bat again so dependencies and migrations are current. Copy private configuration and data only to the intended local installation. For common problems involving missing runtimes, client settings, redirect mismatch or sitemap discovery errors, use the [troubleshooting section](/docs/#troubleshooting). Share a sanitized reproduction through the public [GitHub issue tracker](https://github.com/LatentInk/google-indexing-monitor/issues) if the problem persists.
