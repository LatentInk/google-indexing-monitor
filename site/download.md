# Download IndexTrack
Get the current Windows-ready source package from GitHub and run the dashboard locally with your own Google Cloud project.
Download

## Choose your download

The ZIP contains the application source, Windows setup and start scripts, dependency manifests, documentation, and tests. The package includes an example configuration and a fictional demo workspace. You install the runtime dependencies during setup.

- [Download main branch ZIP](https://github.com/LatentInk/google-indexing-monitor/archive/refs/heads/main.zip) for the current source.
- [Browse the repository](https://github.com/LatentInk/google-indexing-monitor) to review the source before running it.
- [View commit history](https://github.com/LatentInk/google-indexing-monitor/commits/main/) to see changes and select an earlier revision if needed.
- [GitHub releases](https://github.com/LatentInk/google-indexing-monitor/releases) lists any tagged releases published by the project.

## System requirements

- Windows 10 or 11 with access to a local terminal.
- Python 3.11 or newer with Python on PATH.
- Node.js 22.12 or newer with npm on PATH.
- An internet connection for dependency installation and Google API calls.
- A Google account with Search Console property access for live monitoring.
- Your own Google Cloud OAuth web client configuration for live monitoring.

## Install and run

1. Download and extract the ZIP into a private folder on your computer.
2. Install [Python](https://www.python.org/downloads/) and [Node.js](https://nodejs.org/en/download).
3. Open the extracted folder and run setup.bat. Wait for the dependency installation and database migration to finish.
4. Run start.bat and open http://localhost:8000 in your browser if it does not open automatically.
5. Explore the demo. Follow the Google OAuth walkthrough in the [installation and documentation guide](/docs/#connect-your-google-account) to use your own properties.

## Updates and backups

Download the latest code or use Git to update a clone. Before updating a live installation, stop the app, export or snapshot your data, and preserve the original .env and its encryption key. Read the commit history for changes, run setup.bat again, then restart. Keep backups outside public and synchronized folders unless you have deliberately secured those locations.

## Privacy

The application runs on your computer. The website does not receive your Google credentials, local URL inventory, database, or inspection history. Installing the dependencies and connecting Google require internet requests. Review the [privacy policy](/privacy/) and the [source repository](https://github.com/LatentInk/google-indexing-monitor) for more details.

If you encounter a problem, open a sanitized issue through [Contact us](/contact/).
