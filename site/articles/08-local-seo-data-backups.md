# Back up and export IndexTrack data for a safer SEO workflow
Protect local inspection history, prepare reports, restore a workspace and make informed decisions about data retention.
Data ownership
Published: 2026-12-22

A local monitoring tool gives you control over where the application records live. That control has a practical consequence: you are responsible for preserving the information you need and deleting what you no longer wish to retain. IndexTrack uses a SQLite database to keep property inventories, inspection records, job progress, settings and review information. Its Settings view supports exports and database snapshots. A thoughtful backup and reporting routine helps users maintain continuity across updates, computer changes or accidental file loss while keeping private website data within their intended boundaries.

## Know what is inside your workspace

The local data directory holds separate databases for demo and live modes. A live database can contain property identifiers, individual URLs, sitemap information, inspection details, status changes, queue state and encrypted OAuth token records. The demo database contains fictional examples. The .env file separately holds your credentials and the encryption key needed to decrypt live token records. Since the database as a whole is not encrypted by the application, protect it using operating system permissions and suitable storage controls. Treat copies of the database with the same care.

## Choose between an export and a snapshot

A CSV export is useful when you want a practical set of URL records for analysis, a client report or comparison against a spreadsheet. A database snapshot is a broader copy that preserves the application's database state, including records and settings needed to restore the workspace. Consider your objective before selecting an option. For a report you might only need a filtered set of findings. For recovery after an update or a computer failure, you need a restorable snapshot and, for continuing Google connectivity, the matching private configuration and key.

## Prepare a backup before updating

Before you install a new version, make a consistent snapshot from the local application. Keep a private copy of the original .env and its encryption key separately in a location you control. Verify the exported or snapshot file was saved where you expected. Stop the application before replacing code or working directly with the database files. This is especially important for SQLite because it uses a write-ahead log during operation. The included backup function creates a consistent snapshot and is preferable to copying an active database without understanding its accompanying files.

## Store copies based on sensitivity

A backup location should match the sensitivity of the records and the consequences of loss. If your workspace contains private projects, avoid shared folders that allow unintended access. Consider encrypted storage and permission controls suitable for your environment. If you use a cloud backup provider, review its access, encryption and retention practices. Protect the encryption key and credentials separately from copies you may share. Keeping multiple copies can increase resilience, while additional uncontrolled copies can increase exposure. Document which locations contain each backup so you can manage them later.

## Produce a report from a CSV

For a report, export URL records and open a working copy in your preferred spreadsheet application. Filter to the intended property and remove columns and URLs unnecessary for the audience. Include the date of the data collection, explain whether results cover the whole inventory or selected pages, and distinguish uninspected records and request errors from valid recorded outcomes. If a report is shared with a client, check that it contains only their relevant information. Preserve the original export privately so the working copy can be recreated if needed.

## Restore into a clean installation

If you need to recover a workspace, stop the local server first. Install or prepare the intended source version and retain a backup of any existing data in that installation. Restore a known snapshot into a clean data directory, using the filename appropriate to demo or live mode. Restore the corresponding environment configuration if you intend to reconnect the existing encrypted token records. Run setup when required for dependencies and schema migrations, then reopen the application and verify properties, recorded history and settings. The [documentation](/docs/#reports-retention-and-backups) describes the supported approach.

## Decide on inspection history retention

Some users want a long history to examine seasonal changes or compare technical migrations. Others prefer to keep a smaller window of recorded observations. IndexTrack's retention setting supports choosing an appropriate period for inspection history, and zero retains the history indefinitely. Align the choice with your reporting, accountability and storage needs. Remember that previously created snapshots and CSV files can continue to exist even after records expire in the active workspace. Review those external copies according to the same retention decision when they are no longer needed.

## Remove an old workspace thoughtfully

When you stop monitoring a project, consider whether a final export is needed. Disconnect Google authorization if the connection is no longer required and revoke access from your Google account where appropriate. Stop the server before removing the local database and private configuration. Confirm whether backup copies and generated reports should be retained or removed. These are separate files under your control. The local application is designed around that ownership, giving you the ability to decide what persists without relying on a hosted account or central database.

## Create a simple recurring routine

Choose a backup frequency that reflects how often inspection records change. Verify each snapshot can be located, protect the private configuration, and keep a short record of the IndexTrack version used for major backups. Before sharing any CSV, sanitize it for its intended recipient. Review data retention at sensible intervals and check your storage settings if a new backup system is introduced. Visit the [privacy policy](/privacy/) to understand the distribution website and local app boundaries. A consistent routine lets you benefit from historical indexing observations while maintaining practical control of the data.
