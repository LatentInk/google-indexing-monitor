# Privacy policy
How the IndexTrack website and local application handle data, permissions and user-controlled storage.
Privacy

## Scope

This policy describes the IndexTrack distribution website at indextrack.vercel.app and the downloadable application maintained in the project's GitHub repository. The website provides information, documentation and links to downloads. It does not provide a hosted indexing workspace.

## What the website collects

The website does not include user registration, an analytics script, advertising trackers, third-party embedded content, a contact form or application-side cookies. Its pages and assets are served from the website's hosting service. Vercel may process ordinary request metadata, such as IP address, browser information and operational logs, for service delivery and security. See [Vercel's privacy notice](https://vercel.com/legal/privacy-notice).

Download, issue and reference links can lead to GitHub, Google and other external services. These providers process information under their own policies. The website does not embed their tracking scripts. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) and [Google's privacy policy](https://policies.google.com/privacy).

## Data in the local application

When you run the downloaded application, your device communicates with Google Search Console using the Google authorization that you initiate. The app may store property identifiers, discovered URLs, sitemap details, Google inspection responses, status history, queue state, settings and manual review entries in SQLite files on your computer.

OAuth tokens are encrypted locally using the key you configure. Your .env file contains private credentials and that encryption key. Database backups still contain sensitive workspace records, and the full database is not encrypted by the application. Protect your operating-system account, storage device, backups and configuration files accordingly.

## Permissions and outbound requests

The initial Google consent requests read-only Search Console access. If you enable sitemap writing, you grant a broader scope. The application uses those permissions for the supported property, inspection and sitemap operations. Discovery can request publicly available sitemap URLs associated with the chosen property, and dependency setup contacts package services. Google, website hosts and package services may receive normal request information when contacted by your device.

Google credentials, tokens and Search Console data are not sent to the IndexTrack distribution website. The standard local launcher listens on the loopback interface. If you deploy the backend elsewhere, you control that deployment and its security, access, logs, storage and network configuration.

## Retention, export and removal

Workspace information remains in your local data directory. Retention settings govern recorded inspection history, and zero retention keeps it indefinitely. Export and snapshot functions create files under your control. Protect them from unintended sharing.

To disconnect, use Settings in the application. Local connection tokens are removed and live properties are deactivated. Revoke the authorization separately through your [Google account connections](https://myaccount.google.com/connections). To delete remaining workspace data, stop the application and remove its database, configuration and backup copies as appropriate.

## Feedback and third parties

Issues and suggestions submitted to the project's GitHub repository are handled through GitHub and are generally public. Avoid posting private data. IndexTrack does not operate a separate support database or sell application data. If you contact an external host, its own rules and retention practices apply.

## Security and changes

IndexTrack uses a local architecture to limit centralized exposure, but no application, device, provider or network can guarantee absolute security. Keep dependencies and your operating system current, protect your credentials and review the source before running it. Changes to the policy are published with the website source.

For general questions, see [Contact us](/contact/). For a sensitive issue use the repository's private security reporting option if available.
