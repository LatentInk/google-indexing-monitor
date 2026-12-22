# Connecting Google Search Console with privacy in mind
Understand local OAuth configuration, permission scopes, encrypted tokens and responsible handling of your Search Console records.
Privacy and OAuth
Published: 2026-12-22

Google Search Console exposes information that can be valuable and potentially sensitive to website owners. A property list can reveal business relationships and website infrastructure, while URL inspection details can expose paths or canonical decisions. Before authorizing any monitoring tool, understand how access is granted and how the resulting information is stored. IndexTrack uses a local application and a Google Cloud OAuth client controlled by its user. That architecture keeps the application workspace and credentials on your computer and lets you manage the authorization directly.

## Keep control of the OAuth client

An OAuth client identifies an application when it requests Google authorization. IndexTrack's installation instructions guide users to create a Web application client in a Google Cloud project under their own control. Enable the Search Console API and configure the branding, audience and authorized redirect URI. For local operation, the callback address is http://localhost:8000/api/oauth/callback. Its scheme, host, port and path must match the configured callback. You then provide the client ID and secret in the private environment file created during local setup.

## Understand the permission request

The application initially requests the read-only Search Console scope, which allows the supported property and inspection operations. Authorization permits the app to access data available to the selected Google account under the granted scope. The password is handled by Google's own sign-in process. Read the consent information carefully, particularly if you are signed into several Google accounts. If a required property is missing after authorization, review the account's permission level in Search Console. See [Google Search Console authorization](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing) for scope details.

## Enable broader access only when needed

The default read-only scope supports the common monitoring workflow. IndexTrack provides an optional setting to enable sitemap write access if you intend to submit sitemaps from the local dashboard. The associated Google authorization is broader, so decide whether your workflow actually requires it. Many users can perform regular URL inspections, discover sitemaps and review recorded history using read-only access. Keep sitemap submission approvals focused on the website and account you intend to manage. Google's authorization and Search Console property permissions determine which operations succeed.

## Understand encrypted local token storage

IndexTrack exchanges the OAuth authorization code locally and supports offline refresh. It uses a Fernet encryption key you create to protect the token stored in its SQLite database. The key and client credentials are configured through the private .env file. Keep this key separate from any backup you share or store in another location. Encryption of token records protects those records from straightforward reading without the key, but the database also contains ordinary workspace information that should be protected by your computer and storage access controls.

## Choose a safe installation location

The standard Windows launcher binds to the loopback network address on your own computer. Navigate to http://localhost:8000 to use the dashboard. Put the installation in a folder where other users of the computer do not have unnecessary access. Be mindful of folders synchronized with cloud services or shared across devices. If your storage is backed up automatically, know where the copies reside and who can access them. The distribution website does not require a local workspace upload, and your inspection records remain in the application's local database.

## Recognize the limits of test mode

Many individual users create an external Google OAuth configuration in Testing and add their own Google account as a test user. Testing authorizations involving Search Console scopes can expire after seven days, so reconnect when necessary or review your Google Cloud application's appropriate publication and verification options. Google Workspace administrators may also control third-party app access. These are Google authorization policies, and IndexTrack does not circumvent them. The [Google OAuth production readiness overview](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview) describes different application states and their effects.

## Handle reports and support with the same care

Exporting a CSV creates another copy of URL records. A SQLite snapshot preserves additional workspace information and may contain encrypted tokens. Treat both as sensitive if they concern real projects. Before sending diagnostic information to a public GitHub issue, reproduce the issue with demo data if possible, or remove domain names, credentials, tokens and identifying fields. Describe the operation and the observed behavior without posting a private database or an entire environment file. The [contact page](/contact/) explains available support and private security reporting routes.

## Disconnecting and revoking authorization

If you stop using IndexTrack with a Google account, open the local Settings page and disconnect. The application clears its stored grant and deactivates previously synchronized live properties. Existing records remain on your computer until you remove them. To revoke authorization with Google itself, visit your [Google account connections](https://myaccount.google.com/connections) and remove the relevant grant. To delete the workspace completely, first stop the local service and then remove its data files, private configuration, exports and backups that you no longer need.

## Make privacy part of setup

Before your first live connection, follow the [installation documentation](/docs/#connect-your-google-account), create a unique key, review your account and permission choices, and decide where to keep protected backups. Begin with a small property and confirm you can disconnect and reconnect when necessary. A well-defined procedure is easier to maintain when monitoring multiple sites. The combination of a locally controlled web client, read-only access for routine operations and private workspace storage gives you meaningful control, while ongoing device security and careful handling of exported records remain important parts of that process.
