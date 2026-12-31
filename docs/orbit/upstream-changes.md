# Upstream tracking

Fork https://github.com/ongsho/orbit-photos from https://github.com/open-noodle/gallery. Compare with cfb9f9767c58b2a6ccdb9d9867a928177409fa5e using git diff --stat. Keep Gallery and Immich attribution and the AGPL license.

Isolate commercial code under Gallery namespaces and migrations-gallery. Maintain the migration ORDER file. Recheck permission decorators, insert paths, quota counters, SHOWN_ALBUMS, backup transport and the root redirect at each rebase. Do not apply the stock revert script to an Orbit database without exporting billing and storage records. Never run upstream release automation against Orbit production.

## December 2026 fork changes

- Added the Orbit Nest controller, service, repositories and migration 1802400000000. Hooks sit in the upload services, AuthGuard, AuthService, AssetRepository, metadata extraction, error handling and test fixtures.
- Reused the SvelteKit route tree. The root presents Orbit to everyone. Signed-in users open /photos from My photos. First-run setup and restore remain at /setup until initialization.
- Updated Android configuration, launcher asset, account entry, media permission request, timeline, backup album choices, privacy checks, backup screen and notification labels. Upstream internal Kotlin namespaces stay in place. iOS sources are unchanged.
- Added a separate Compose file and no production credentials. The upstream Docker images, release jobs, Play signing and legacy clients remain upstream artifacts.

## What's new in Orbit Photos for Android 0.1.2

- Sign in to open Photos. On first use, choose which local media to show. Backup still needs a separate decision.
- Tap the profile picture to expand Cloud storage and Subscription. Usage follows your plan and uses the same decimal units as the web account. Reserved space and remaining capacity come from the signed-in account.
- Open Billing for receipt history or Authorized devices to see sessions. Both lists are read-only. Purchases stay on the website.
- The default theme, launcher icon, sign-in screen and Settings cards use Orbit's web colors. Custom palette choices remain available.

This release is specific to Orbit Android. The shared upstream release feed and iOS are unchanged.

## What's new in Orbit Photos for Android 0.1.3

Open Storage plans from your profile or from Backup on a free account. Compare monthly, three-month and yearly totals. In the website APK, use a payment code or continue to the website for hosted checkout when available. Returning from the browser refreshes your plan. The Play build omits redemption and payment links.
