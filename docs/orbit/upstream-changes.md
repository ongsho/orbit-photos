# Upstream tracking

Fork https://github.com/ongsho/orbit-photos from https://github.com/open-noodle/gallery. Compare with cfb9f9767c58b2a6ccdb9d9867a928177409fa5e using git diff --stat. Keep Gallery and Immich attribution and the AGPL license.

Isolate commercial code under Gallery namespaces and migrations-gallery. Maintain the migration ORDER file. Recheck permission decorators, insert paths, quota counters, SHOWN_ALBUMS, backup transport and the root redirect at each rebase. Do not apply the stock revert script to an Orbit database without exporting billing and storage records. Never run upstream release automation against Orbit production.

## December 2026 fork changes

- Added the Orbit Nest controller, service, repositories and migration 1802400000000. Hooks sit in the upload services, AuthGuard, AuthService, AssetRepository, metadata extraction, error handling and test fixtures.
- Reused the SvelteKit route tree. The root presents Orbit to everyone. Signed-in users open /photos from My photos. First-run setup and restore remain at /setup until initialization.
- Updated Android configuration, launcher asset, account entry, media permission request, timeline, backup album choices, privacy checks, backup screen and notification labels. Upstream internal Kotlin namespaces stay in place. iOS sources are unchanged.
- Added a separate Compose file and no production credentials. The upstream Docker images, release jobs, Play signing and legacy clients remain upstream artifacts.
