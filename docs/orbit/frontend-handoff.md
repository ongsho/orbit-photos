# Orbit Photos frontend handoff for Claude Code

**Snapshot** · Branch `orbit` at `34460d6` · [Public site](https://storage.devxbd.com/) · [Source at this revision](https://github.com/ongsho/orbit-photos/tree/34460d6/web)

## Start here

The authoritative checkout is on **server2** in `/home/ongsho/projects/op-workspace`. Run all project commands, installs, tests, builds and Docker operations there. Ongsho08 is for SSH and reading the handoff only. Keep web changes in `web/`. Android and iOS are outside this handoff.

```sh
ssh server2
cd /home/ongsho/projects/op-workspace
git status --short --branch
git log -1 --oneline
cat AGENTS.md CLAUDE.md web/AGENTS.md
. ~/.nvm/nvm.sh
node --version
pnpm --version
```

Preserve unrelated work. Check the current branch and nested guidance before editing. The last inspected environment had Node 24.21.0 and pnpm 12.26.0. Use the existing workspace and SDK. A clean checkout needs the workspace dependencies and SDK build described in the root and web guides.

**Suggested first message to Claude**

> Read docs/orbit/frontend-handoff.md and the repository instructions on server2. Inspect the routes and components relevant to my following request. Keep Orbit branding, English and Bangla, existing session handling, plan-based quotas and disabled payment providers intact. Change only the requested web UI. Test the affected flows on mobile and desktop, then report changed files, checks and any unverified behavior. Report deployment separately from a successful build.

## Where to edit

Paths below are relative to `web/` unless they start with `server/` or `docs/`. The full route index is at the end.

| User task | Start in | What to look for |
| --- | --- | --- |
| Change the homepage | `src/routes/+page.svelte`, `src/lib/gallery/OrbitHero.svelte`, `OrbitScenes.svelte`, `OrbitAlbums.svelte` | Root renders Orbit. Hero owns the headline, the sign-in/register/photos CTA and the scroll film: five chapters pinned to one stage, driven by scroll progress with helpers in `orbit/film.ts`. Reduced motion gets a static version (`.still`). Scenes holds the map, memories and share-link animations. Albums holds the sample album picker and its storage gauge. Sample data is in `orbit/samples.ts`. |
| Change the public shell | `src/lib/gallery/Orbit.svelte` | Shared header, links, language, FAQ, download and footer. Plans and checkout are in `OrbitPlans.svelte`, legal and source pages in `OrbitPages.svelte`, email forms in `OrbitAccess.svelte`, and the photo layout around sign-in in `OrbitAuthFrame.svelte`. The language choice lives in `orbit/language.svelte.ts`. Many route files render the same component. Check conditions based on `page.url.pathname`. |
| Change branding | `static/orbit.svg`, `static/orbit-preview/`, `src/app.html`, `src/lib/components/shared-components/Logo.svelte` | Logo, local sample WebPs (square crops in `s/`), shell metadata and inherited logo component. Photo credits are in `docs/orbit/landing-images.md`. Check route titles as well as runtime config. |
| Change sign-in | `src/routes/login/+page.ts`, `src/routes/auth/login/+page.svelte`, `src/lib/components/layouts/AuthPageLayout.svelte` | Login alias and actual form. Preserve safe return navigation, OAuth and passkey behavior where enabled. |
| Change account or billing | `src/lib/gallery/OrbitAccount.svelte`, `src/routes/account/+layout.ts` | Protected tabs, profile, expiry, usage, pending reservations, receipts and links to photos/settings. Subscription prices and checkout render in OrbitPlans.svelte. |
| Change device management | `src/routes/account/devices/+page.ts`, `src/routes/(user)/user-settings/DeviceList.svelte` | Session query, active device state and session revocation. Reuse the existing confirmations. |
| Change plan presentation | `src/lib/gallery/orbit-plan.ts`, `src/lib/gallery/OrbitPlans.svelte` | Types, money formatting, exact decimal parsing, storage meter and 1/3/12-month selection. |
| Change plan administration | `src/routes/admin/orbit/+page.svelte`, `src/routes/admin/+layout.ts` | Administrator access, plan editing, email and provider availability, manual settlement with confirmation. |
| Change signed-in navigation | `src/lib/components/shared-components/navigation-bar/AccountInfoPanel.svelte`, `src/lib/components/shared-components/side-bar/StorageSpace.svelte` | Account and admin links, sidebar and compact storage meter. |
| Change the actual photo grid | `src/routes/(user)/photos/[[assetId=id]]/+page.svelte`, `src/lib/components/timeline/Timeline.svelte`, `src/lib/gallery/filtered-timeline/FilteredTimelinePage.svelte` | Real assets, filters, selection, actions and optional viewer. The public film and scenes use sample photos only. |
| Change media tools | `src/lib/components/asset-viewer/`, `src/lib/components/album-page/`, `src/lib/components/search/`, `src/lib/components/share-page/` | Viewer, album, search and share interfaces. Check access for each viewer and asset. |
| Change global UI | `src/routes/+layout.svelte`, `src/routes/+error.svelte`, `src/routes/UploadPanel.svelte`, `src/routes/DownloadPanel.svelte` | App-wide wrappers, errors and transfer panels. Changes can affect every route. |

## How the app fits together

- Svelte 5 with TypeScript and SvelteKit. `src/routes/+layout.ts` sets SSR off and client rendering on, initializes the app and checks maintenance mode. Inspect the hydrated page in a browser. An HTTP 200 alone can be the SPA shell.
- SvelteKit page files render UI. Sibling `+page.ts` files load data or redirect. Layouts handle shared initialization and guards. Use `src/lib/route.ts` and `Route.continue` for safe internal navigation.
- The inherited gallery uses `@immich/ui`, Tailwind, `@immich/sdk`, TanStack Query, managers and Svelte stores. See `src/lib/queries/`, `src/lib/managers/auth-manager.svelte.ts`, `src/lib/utils/auth.ts` and `src/lib/stores/`. Follow `web/AGENTS.md` for new query modules, explicit extensions and `#lib/` imports.
- Orbit's commercial components currently use same-origin fetch calls. The account and admin layouts call `authenticate`, with the admin flag for administration. Keep backend authorization intact. Public share links have their own access rules.
- Styling starts at `src/app.css` and `src/styles/gallery-theme.css`. Orbit tokens, fonts and shared classes are in `src/lib/gallery/orbit/orbit.css`; components use scoped CSS and variables such as `--ink`, `--muted`, `--accent`, `--line` and `--wash`. Check the `.dark` theme. Keep the real photography and the scroll and looping motion inspired by [Noodle Gallery](https://opennoodle.de/).
- Orbit sections use bilingual text helpers. The public switch persists `orbit-language` locally. Check the admin toggle separately. The inherited gallery uses `svelte-i18n` and the language manager. A translation in one system does not automatically update the other.
- Preserve AGPL attribution, third-party notices and the source link. Keep production secrets, signed media URLs and private APK links out of frontend files, screenshots and logs.


## Flows and API contracts

Backend sources are `server/src/gallery/controllers/orbit.controller.ts` and `server/src/gallery/services/orbit.service.ts`. Read these before changing payloads.

| Endpoint | Consumer and behavior |
| --- | --- |
| GET /api/orbit/plans | Public catalog, config, registration readiness, provider list and term-specific prices. Read the config for site name, company, contact, source, timezone and APK availability. |
| GET /api/server/features | Email capability. Check this alongside registration readiness. |
| POST /api/orbit/email | Public registration or recovery request. Registration collects name, email and acceptance first. |
| POST /api/orbit/verify | Password selection after email verification or reset. Read the token from the URL fragment, remove it from browser history and never log it. |
| GET /api/orbit/entitlements | Signed-in user's plan, subscription status, expiry, storage and feature permissions. |
| GET /api/orbit/receipts | Current user's payment history. Preserve loading, empty, failure and retry states. |
| POST /api/orbit/checkout | Website checkout only. When enabled the server supplies the redirect URL. The backend handles GET/POST /api/orbit/return/:id and verification. A browser redirect alone cannot activate a plan. |
| PUT /api/orbit/plans | Admin plan update. Convert displayed monthly amounts and decimal GB to integer minor units and bytes. |
| POST /api/orbit/settle | Admin recording of a verified payment. Never test this with production accounts. |

**Auth boundaries.** Public signup is `/register`. The separate `/auth/register` route is for first-admin setup and redirects once initialized. Keep `/setup` protected by the bootstrap flow. `/login` is an alias of `/auth/login`. Check signed-out redirects for all account and admin pages. Existing gallery routes such as `/buy` come from upstream. Orbit subscription management is under `/account/subscription`.

**Storage.** Free means local Android gallery access after login, zero cloud storage and no uploads. The website cannot browse a phone's local library. Paid backup requires consent. Treat upload permission independently from quota. The account meter uses entitlements. The gallery sidebar uses `getStorageQuery()`; `server/src/services/server.service.ts` maps legacy disk fields to the owner's quota and usage. Never display the host's disk capacity as a customer limit. Include reservations when calculating available space and avoid division by zero.

**Plans.** Seeded monthly examples are Free 0 GB / ৳0, Lite 10 GB / ৳25, Standard 20 GB / ৳39 and Pro 50 GB / ৳89. Render the actual API entries for each term. Prices are integer minor units and 1 GB equals 1,000,000,000 bytes. Use the configured timezone for receipts.

**Availability at inspection.** The live catalog returned all four plans for each of three terms. Registration readiness was true but email was disabled, so signup and password reset email delivery are paused. The public APK field was empty. No payment provider was enabled. Keep bKash, SSLCommerz and EPS disabled until merchant credentials and sandbox verification are complete. Keep checkout on the website only. Do not add purchase links to Android. Verify current settings before changing related copy.

## Verification and release

From the remote checkout, use the smallest relevant checks first. Run heavy tasks sequentially. These are commands for a prepared workspace.

```sh
cd /home/ongsho/projects/op-workspace/web
pnpm prepare
pnpm test --run src/lib/gallery/OrbitHero.spec.ts src/lib/gallery/OrbitPlans.spec.ts src/lib/gallery/orbit-plan.spec.ts src/routes/page.spec.ts
pnpm check:svelte
pnpm check:typescript
git diff --check
```

Vitest uses Chromium through Playwright. If its expected browser revision is missing, check the installed Playwright version and use a matching browser on server2. The Orbit specs cover the CTA, the scroll film, reduced motion, plan prices and terms, closed checkout, decimal conversion and meter edge cases. They do not exercise real email, gateway settlement or storage uploads.

**Build caution.** The current Docker preview mounts the checkout's `web/build` at `/build/www`. A build in that directory can interrupt the running site. For validation use a separate prepared checkout on server2 with its own output. In its `web/` directory run `RAYON_NUM_THREADS=2 NODE_OPTIONS=--max-old-space-size=3100 pnpm build`. Keep the active bundle and a rollback copy until release checks pass. See `docs/orbit/deployment.md` for staging. The active preview Compose directory is `~/.config/orbit-preview`. Verify mounts before deploying. The running server can retain old HTML until the web service restarts. Confirm the actual rendered UI after release.

| Smoke test | Expected result |
| --- | --- |
| Home at 320, 360, 390, 768, 1024 and 1440 px | English and Bangla fit. No horizontal scrolling. Scroll the whole film in both directions. Check keyboard navigation, the album switches and reduced motion. |
| Pricing and account subscription | Switching terms shows the API total. Disabled gateways cannot start checkout. |
| Signed out and non-admin | Private account pages require login. A regular user cannot manage plans. |
| Free and paid fixtures | Free shows 0 GB. A 20 GB limit with 3.2 GB used and 0.8 GB reserved leaves 16 GB. Check both account and gallery sidebar. |
| Email and receipts | Show unavailable email status when disabled. Test invalid links, empty history and request failures without using customer records. |
| Gallery and sharing | On staging, open an album, a media viewer and a permitted share. Check that a second unrelated account cannot access private media. |

## Complete page source index

Generated from tracked files at the revision above. Paths in the second column are relative to `web/src/routes/`. Parenthesized groups do not appear in URLs. Square brackets indicate parameters, double brackets indicate optional segments and an equals sign names a matcher. A route's presence only establishes that source exists. Permissions, configuration and available services determine what works.


108 entries including 8 with a page loader only.

### Public, setup and system

| URL pattern | Source file |
| --- | --- |
| `/` | `+page.svelte` |
| `/contact` | `contact/+page.svelte` |
| `/download` | `download/+page.svelte` |
| `/forgot-password` | `forgot-password/+page.svelte` |
| `/link` | `link/+page.ts` |
| `/login` | `login/+page.ts` |
| `/maintenance` | `maintenance/+page.svelte` |
| `/pricing` | `pricing/+page.svelte` |
| `/privacy` | `privacy/+page.svelte` |
| `/refund` | `refund/+page.svelte` |
| `/register` | `register/+page.svelte` |
| `/reset-password` | `reset-password/+page.svelte` |
| `/setup` | `setup/+page.svelte` |
| `/source` | `source/+page.svelte` |
| `/terms` | `terms/+page.svelte` |
| `/verify-email` | `verify-email/+page.svelte` |

### Authentication

| URL pattern | Source file |
| --- | --- |
| `/auth/change-password` | `auth/change-password/+page.svelte` |
| `/auth/login` | `auth/login/+page.svelte` |
| `/auth/logout` | `auth/logout/+page.svelte` |
| `/auth/onboarding` | `auth/onboarding/+page.svelte` |
| `/auth/passkey` | `auth/passkey/+page.svelte` |
| `/auth/pin-prompt` | `auth/pin-prompt/+page.svelte` |
| `/auth/register` | `auth/register/+page.svelte` |

### Account

| URL pattern | Source file |
| --- | --- |
| `/account` | `account/+page.svelte` |
| `/account/billing` | `account/billing/+page.svelte` |
| `/account/devices` | `account/devices/+page.svelte` |
| `/account/storage` | `account/storage/+page.svelte` |
| `/account/subscription` | `account/subscription/+page.svelte` |

### Gallery and sharing

| URL pattern | Source file |
| --- | --- |
| `/albums` | `(user)/albums/+page.svelte` |
| `/albums/[albumId=id]/[[photos=photos]]/[[assetId=id]]` | `(user)/albums/[albumId=id]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/archive/[[photos=photos]]/[[assetId=id]]` | `(user)/archive/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/buy` | `(user)/buy/+page.svelte` |
| `/explore` | `(user)/explore/+page.svelte` |
| `/favorites/[[photos=photos]]/[[assetId=id]]` | `(user)/favorites/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/folders/[[photos=photos]]/[[assetId=id]]` | `(user)/folders/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/import` | `(user)/import/+page.svelte` |
| `/install` | `(user)/install/+page.svelte` |
| `/locked/[[photos=photos]]/[[assetId=id]]` | `(user)/locked/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/map/[[photos=photos]]/[[assetId=id]]` | `(user)/map/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/memories` | `(user)/memories/+page.svelte` |
| `/memories/[id]/[[photos=photos]]/[[assetId=id]]` | `(user)/memories/[id]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/memory/[[photos=photos]]/[[assetId=id]]` | `(user)/memory/[[photos=photos]]/[[assetId=id]]/+page.ts` |
| `/partners/[userId]/[[photos=photos]]/[[assetId=id]]` | `(user)/partners/[userId]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/people` | `(user)/people/+page.svelte` |
| `/people/[personId]/[[photos=photos]]/[[assetId=id]]` | `(user)/people/[personId]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/people/manage` | `(user)/people/manage/+page.svelte` |
| `/photos/[[assetId=id]]` | `(user)/photos/[[assetId=id]]/+page.svelte` |
| `/places` | `(user)/places/+page.svelte` |
| `/recently-added/[[photos=photos]]/[[assetId=id]]` | `(user)/recently-added/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/s/[slug]/[[photos=photos]]/[[assetId=id]]` | `(user)/s/[slug]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/search/[[photos=photos]]/[[assetId=id]]` | `(user)/search/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/share/[key]/[[photos=photos]]/[[assetId=id]]` | `(user)/share/[key]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/shared-links` | `(user)/shared-links/(list)/+page.svelte` |
| `/shared-links/[id]/edit` | `(user)/shared-links/(list)/[id]/edit/+page.svelte` |
| `/sharing` | `(user)/sharing/+page.svelte` |
| `/sharing/sharedlinks` | `(user)/sharing/sharedlinks/+page.ts` |
| `/spaces` | `(user)/spaces/+page.svelte` |
| `/spaces/[spaceId]/[[photos=photos]]/[[assetId=id]]` | `(user)/spaces/[spaceId]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/spaces/[spaceId]/activity` | `(user)/spaces/[spaceId]/activity/+page.svelte` |
| `/spaces/[spaceId]/albums` | `(user)/spaces/[spaceId]/albums/+page.svelte` |
| `/spaces/[spaceId]/albums/[albumId=id]/[[photos=photos]]/[[assetId=id]]` | `(user)/spaces/[spaceId]/albums/[albumId=id]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/spaces/[spaceId]/libraries` | `(user)/spaces/[spaceId]/libraries/+page.svelte` |
| `/spaces/[spaceId]/members` | `(user)/spaces/[spaceId]/members/+page.svelte` |
| `/spaces/[spaceId]/people` | `(user)/spaces/[spaceId]/people/+page.svelte` |
| `/spaces/[spaceId]/people/[personId]/[[photos=photos]]/[[assetId=id]]` | `(user)/spaces/[spaceId]/people/[personId]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/tags/[[photos=photos]]/[[assetId=id]]` | `(user)/tags/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/trash/[[photos=photos]]/[[assetId=id]]` | `(user)/trash/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/user-settings` | `(user)/user-settings/+page.svelte` |
| `/utilities` | `(user)/utilities/+page.svelte` |
| `/utilities/cleanup` | `(user)/utilities/cleanup/+page.svelte` |
| `/utilities/cleanup/[queue=cleanupQueue]/[[photos=photos]]/[[assetId=id]]` | `(user)/utilities/cleanup/[queue=cleanupQueue]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/utilities/cleanup/rewind/[monthDay]/[[photos=photos]]/[[assetId=id]]` | `(user)/utilities/cleanup/rewind/[monthDay]/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/utilities/duplicates/[[photos=photos]]/[[assetId=id]]` | `(user)/utilities/duplicates/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/utilities/geolocation` | `(user)/utilities/geolocation/+page.svelte` |
| `/utilities/geolocation/photos/[photoId]` | `(user)/utilities/geolocation/photos/[photoId]/+page.ts` |
| `/utilities/large-files/[[photos=photos]]/[[assetId=id]]` | `(user)/utilities/large-files/[[photos=photos]]/[[assetId=id]]/+page.svelte` |
| `/workflows` | `(user)/workflows/+page.svelte` |
| `/workflows/[workflowId]` | `(user)/workflows/[workflowId]/+page.svelte` |

### Administration

| URL pattern | Source file |
| --- | --- |
| `/admin` | `admin/+page.svelte` |
| `/admin/backups` | `admin/backups/+page.svelte` |
| `/admin/backups/attempts` | `admin/backups/attempts/+page.svelte` |
| `/admin/backups/settings` | `admin/backups/settings/+page.svelte` |
| `/admin/backups/snapshots` | `admin/backups/snapshots/+page.svelte` |
| `/admin/face-cleanup` | `admin/face-cleanup/+page.svelte` |
| `/admin/face-cleanup/[personId]` | `admin/face-cleanup/[personId]/+page.svelte` |
| `/admin/face-cleanup/declined` | `admin/face-cleanup/declined/+page.ts` |
| `/admin/face-cleanup/people` | `admin/face-cleanup/people/+page.svelte` |
| `/admin/face-cleanup/people/[personId]` | `admin/face-cleanup/people/[personId]/+page.svelte` |
| `/admin/face-cleanup/resolutions` | `admin/face-cleanup/resolutions/+page.svelte` |
| `/admin/face-cleanup/scan` | `admin/face-cleanup/scan/+page.svelte` |
| `/admin/jobs-status` | `admin/jobs-status/+page.ts` |
| `/admin/library-management` | `admin/library-management/(list)/+page.svelte` |
| `/admin/library-management/[id]` | `admin/library-management/[id]/+page.svelte` |
| `/admin/library-management/[id]/edit` | `admin/library-management/[id]/edit/+page.svelte` |
| `/admin/library-management/new` | `admin/library-management/(list)/new/+page.svelte` |
| `/admin/maintenance` | `admin/maintenance/+page.svelte` |
| `/admin/maintenance/integrity-report/[type]` | `admin/maintenance/integrity-report/[type]/+page.svelte` |
| `/admin/orbit` | `admin/orbit/+page.svelte` |
| `/admin/queues` | `admin/queues/+page.svelte` |
| `/admin/queues/[name]` | `admin/queues/[name]/+page.svelte` |
| `/admin/server-status` | `admin/server-status/+page.svelte` |
| `/admin/storage-migration` | `admin/storage-migration/+page.svelte` |
| `/admin/system-settings` | `admin/system-settings/+page.svelte` |
| `/admin/user-management` | `admin/user-management/+page.ts` |
| `/admin/users` | `admin/users/(list)/+page.svelte` |
| `/admin/users/[id]` | `admin/users/[id]/+page.svelte` |
| `/admin/users/[id]/edit` | `admin/users/[id]/edit/+page.svelte` |
| `/admin/users/new` | `admin/users/(list)/new/+page.svelte` |
