# HTTP contract

Keep existing /api authentication, device sessions, media downloads and gallery routes. Orbit additions use /api/orbit. Public plans return integer minor units and bytes. Authenticated entitlements derive the owner from the session. Never accept a user ID, plan, admin role or quota on registration.

The authenticated upload permission also covers bulk duplicate probes. A missing or expired grant must deny creation. A shared link cannot grant storage independently. Existing clients can keep reading authorized assets. Clients without entitlement support may see upload failures. New clients must skip backup when talking to a server without entitlement support.

Use short-lived single-use verification links. Keep secrets out of access logs by using URL fragments. Registration must remain unavailable until initial setup is complete.

## Implemented endpoints under /api/orbit

| Method and path | Caller | Purpose |
| --- | --- | --- |
| GET plans | Public | Active prices, checkout availability, registration status and public brand fields |
| POST email | Public after setup | Send or resend a single-use link. Supply purpose register, email, name and accepted=true, or purpose reset and email |
| POST verify | Token holder | Supply token, password and confirm. Registration creates a non-admin via BaseService. Recovery replaces the password and revokes sessions |
| GET entitlements | Account | Effective plan, expiration, reserved and used bytes, upload capability |
| POST checkout | Same-origin session | Select provider, code and months. Phone and provider-specific address fields accompany the request. The server looks up the price |
| GET or POST return/:id | Gateway or browser | Validate payment independently and redirect to history |
| GET receipts | Account | Payments for the authenticated owner only |
| PUT plans | Administrator with systemConfig.update | Change paid plan capacity, monthly rate and activation |
| POST settle | Administrator with adminUser.update | Record an independently verified amount, currency, months, email, plan code and reference |

The public registration form collects a name, address and consent first. Users choose and confirm a password after proving access to the mailbox. Reopening /register and resubmitting replaces the previous link. The server stores a digest for 30 minutes. Rate limits apply to email and client IP. Existing /auth/login, /auth/register (administrator setup), /user-settings and /photos remain in place.

The first version denies shared-link uploads and unreserved server imports. Read permissions remain in the existing access layer. Orbit endpoints still need generated SDK and OpenAPI review.

## Account storage

Android reads the authenticated `GET /api/orbit/entitlements` response when the account opens. It shows the plan name, committed bytes and limit in decimal units. The per-account cache uses a new key so an upgrade cannot display a previously cached host disk. Cached data is for display only. Backup authorization still requires a fresh server check.

The legacy `GET /api/server/storage` response keeps its existing field names for older clients and both web sidebar layouts. Its values describe only the authenticated account, including for admins. Available bytes exclude pending reservations. A zero limit means no upload allowance. The usage meter stays at zero for that limit, even when a previous paid subscription has left stored data. Usage above a downgraded limit is shown in full with the meter capped at 100%.

## Profile and administrator quota projection

The authenticated profile, profile update and administrator user responses now expose the effective plan in `orbitPlan` and pending bytes in `orbitReservedBytes`. Their legacy `quotaSizeInBytes` and `quotaUsageInBytes` values come from the same subscription and committed reservations as the storage meter. The user table's raw quota is unchanged. Admin lists fetch the relevant IDs in one query. Public user search and share profiles do not include this projection. A client paired with an older server should show an unavailable plan until it sees the new fields.

Administrator user creation and editing no longer submit a separate GiB quota. Use the paid plan editor for capacity and the existing settlement flow for verified payments. The server statistics quota column now uses the owner's effective capacity. Raw media statistics remain separate from billable usage. See [object storage](object-storage.md) for preview and migration checks.

## Payment codes

- POST /api/orbit/codes requires an administrator session with AdminUserUpdate. Send code (lite, standard or pro), months (1, 3 or 12) and count (1–50). The response contains the codes once. Never log the tokens.
- POST /api/orbit/redeem requires a signed-in session and accepts only token. Success returns activated=true. No plan or amount is accepted from the redeemer. Refresh entitlements and receipts after activation.
- GET /api/orbit/receipts includes zero-value code redemptions under code-prefixed references. These identifiers do not contain the voucher.
