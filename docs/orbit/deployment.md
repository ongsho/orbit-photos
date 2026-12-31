# Staging runbook

Use a fresh Compose project on Ubuntu with Docker Compose v2. Keep production users off this branch until the release checklist is complete.

1. Copy orbit.env.example to a protected path **outside the build context**, for example /etc/orbit/staging.env. Set mode 0600. Set DB_PASSWORD and fill in domain, URL and sender configuration. Never commit the effective environment.
2. Set ORBIT_ENV_FILE to that absolute path and pass the same path with --env-file. From the repository root run `docker compose --env-file "$ORBIT_ENV_FILE" -f docker/orbit.compose.yml config --quiet`. On an isolated staging host use the same command with `up -d --build` in place of `config --quiet`.
3. Keep the loopback port private during first-administrator setup. Configure SMTP in administration and disable unneeded OAuth auto-registration, public uploads, external libraries and import jobs. Verify email delivery. Use a TLS proxy with websocket forwarding and request streaming. Preserve Host and Origin, restrict forwarded headers to trusted proxies and never cache authenticated requests or signed redirects.
4. Use one private B2 bucket, a bucket-scoped application key and the matching HTTPS region endpoint. Server-only IMMICH_S3_* keys are listed in the sample. Verify a test upload, 300-second download redirect and expired link denial. Keep lifecycle removal disabled until restore, multipart cleanup and retention requirements are approved. Back up PostgreSQL and local staging separately.
5. Build Android with public variables only. ORBIT_ENV accepts development, staging and production. The first two use a matching subdomain and application ID suffix. ORBIT_API_URL overrides the HTTPS base. Never send the backend environment to Android CI. Publish a signed APK URL and domain association only after signing. Keep the exact source revision available via ORBIT_SOURCE_URL.

## Web payments

All three modes start off. Enable sandbox only after merchant onboarding. Set a provider's mode to sandbox with its credentials, exercise /account/subscription and the public HTTPS /api/orbit/return/:id routes. Sandbox verification cannot grant storage. Validate bKash v2, SSLCommerz v4 and EPS v1 request and response schemas with the assigned merchant accounts before enabling live mode. Provider contracts, retries, refunds and reconciliation require sandbox testing. EPS is intended for BDT-only stores. Never accept an unverified return as proof of payment.

A verified live transaction locks the owner row, consumes the order once and records a unique provider reference. Identical plan renewals extend the current term. Changing plans replaces the remaining term immediately without proration. Review this policy before taking orders. A failed callback, expired order or price change during checkout requires manual reconciliation. Never manually settle an order that can still succeed automatically.

Administrators can use /admin/orbit for price and capacity changes and independently verified offline receipts. Payment history is at /account/billing. Current defaults multiply monthly pricing by three or twelve. A verified grant permits backup only when the device owner chooses albums and enables it.

## Tests

Run `bash scripts/orbit-test.sh` on Linux with pnpm dependencies and Docker. It creates an isolated PostgreSQL 16 container with no network and a temporary Unix socket. It exercises the migration against a minimal upstream schema and uses mocked payment transports. This does not replace full-schema tests.

## Original object inventory

Set ORBIT_RECONCILE_S3=true to compare the upload/ and library/ prefixes with asset and asset_file paths during the stale upload sweep. The scan reads both listings into memory and logs missing, unmatched and size-mismatch counts. Schedule it only after sizing the worker for the expected bucket inventory. Recheck differences when moves have finished. The scan does not delete B2 objects. Detached pending reservations older than 24 hours are removed only when both upstream transfer and asset records are absent. Report and investigate any attached reservation left behind by a crashed worker.

## Hosted Orbit preview

The deployed Compose overrides use `APP_DOMAIN=storage.devxbd.com` and `APP_URL=https://storage.devxbd.com`. Preserve these overrides during redeployment. The generic example remains configurable. The existing photos.devxbd.com site serves a separate application.

The public route runs through Cloudflare and the server1 Nginx virtual host. Certbot uses the HTTP webroot challenge and reloads Nginx after renewal. Keep the challenge path available over HTTP when redirecting other requests to HTTPS.

Server1 verifies the server2 Docker proxy over TLS using the storage hostname and a pinned origin certificate. Before 2029-12-28, add the replacement public certificate to the proxy trust bundle alongside the current one, reload server1, rotate the server2 origin certificate and key, then verify HTTPS before retiring the old trust entry. Keep the origin private key on server2. Public certificate renewal does not rotate the origin certificate.

Check the redirect with `curl -I http://storage.devxbd.com/`. Verify `curl -fsS https://storage.devxbd.com/api/server/ping` returns pong and confirm the public URL in `/api/orbit/plans`. Open the home page and sign-in form in a clean browser session.

### Web account checks

Open /login in a private window. Confirm that /account/storage and /admin/orbit require authentication. Check /register and /forgot-password against the actual email status in /api/server/features. Before enabling sign-ups, test delivery, link expiry and password recovery with a dedicated staging mailbox.

Use a Free test account and a Standard test account to check /account/storage. The limit should read 0 GB and 20 GB respectively with the original plan seeds. Compare used, reserved and available bytes to /api/orbit/entitlements for each account. Verify /account/devices with a separate disposable session and check /account/billing with a test receipt.

In /admin/orbit enter monthly prices in major currency units and capacities in decimal GB. Confirm the selected term and total before recording a verified settlement. Never record a test payment in production. Keep provider checkout disabled until merchant credentials and verification have passed sandbox tests.

## Android distribution and payment codes

Set ORBIT_DISTRIBUTION=direct only for the signed APK distributed from this website. The default build omits purchase links and redemption. The direct build opens the configured HTTPS website with plan, months and provider only. Sign in to the same account in the browser and check the plan before paying. No account credentials or payment code belong in the URL.

EPS stays off until merchant credentials are available. Configure the sandbox on the backend, verify initialization, cancellation, return verification, duplicate callbacks and totals with the merchant account. Set ORBIT_EPS_SANDBOX_VERIFIED=true only after those checks pass. Live mode additionally requires ORBIT_EPS_MODE=live and the live merchant credentials.

After migration 1802500000000, open /admin/orbit as an administrator. Choose a paid plan, duration and quantity (1–50). Copy the new codes before leaving. Each code is a bearer voucher, so share it privately with its intended recipient. The database retains a digest and audit details. A code expires 30 days after issue. Plan capacity follows the current plan settings.

Redeem from /account/subscription or from Storage plans in the direct Android app. The code determines both the plan and duration. A matching renewal extends the existing term. An active different plan blocks redemption without consuming the code. Successful redemptions appear as zero-value entries in billing. They do not create a payment or enable automatic backup without consent.
