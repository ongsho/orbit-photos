# Acceptance tests

Run the backend build, targeted Vitest and PostgreSQL tests, SDK build, Svelte check and Android Gradle checks. Use disposable databases, synthetic images and isolated credentials.

| Actor or condition | Probe | Expected result |
| --- | --- | --- |
| Anonymous, no admin | Register | No pending user or email |
| Free, including admin | Raw, form, bulk check, resumable, copy, import | Denied, no object or charge |
| Paid, no consent | Open gallery, grant permission | No filename, hash, index, EXIF or media network traffic |
| Paid with consent | Concurrent last-byte uploads | One success, combined usage within limit |
| Interrupted | Retry, wrong size, duplicate checksum, timeout | At most one charge, release abandoned bytes |
| Expired mid-stream | Complete | No new committed asset, local files unchanged |
| Different owner | Download by guessed ID | Denied before signing |
| Partial access | Revoke, move and delete photos offline | Timeline reflects current grants and buckets |
| Existing installation | Apply fresh-only migration | Stop before changing accounts |

Test replayed email tokens, signup privilege injection, password reset revocation, duplicate payment events, B2 outages and orphan scans. Confirm a failed transfer never deletes the original phone file.

## Verification record for cf3bf94

On 2026-12-29, the Svelte compiler check and production static build completed. The native Android debug build produced com.devxbd.orbitphotos.debug, API 30 through target 36, labeled Orbit Photos. DatabaseTimelinesTest passed 25 tests. The APK uses the example hostname. It is suitable for inspecting the build and requires a configured server for login.

The isolated PostgreSQL 16 suite and mocked payment cases passed 8 tests. The server service, storage, reconciliation and foreign key suites passed 368 tests with 1 skipped. The production PostgreSQL 19 image applied 216 migrations through the Orbit migration on a new data volume.

A disposable Nest API with Redis, local disk and PostgreSQL 19 returned 403 for registration before initialization, 201 for first administrator creation and 201 for login. Free permissions rejected a bulk probe and a multipart upload with 403. The test recorded a synthetic 2,500 minor unit Lite receipt via the administrator endpoint. A replay returned 400. Uploading the same 8,146 byte PNG twice yielded one creation and one duplicate. The account endpoint returned one receipt, a 10,000,000,000 byte limit, 8,146 bytes used and zero reserved. Registration with a supplied administrator flag returned 400.

These tests do not certify external SMTP delivery, B2 integrity, gateway settlement or on-device privacy. Run those checks with controlled staging accounts before launch. Android and browser acceptance, the complete upstream regression suite and release signing remain outstanding.

## Hosted checkout and code acceptance

- Run scripts/orbit-test.sh against its isolated PostgreSQL container. Two accounts race for one code. Only the winner gets storage. Check expiry, disabled free grants, renewal and preservation of an active different plan.
- Run the Orbit controller, service and quota Vitest suites with the native dependencies. Check the admin guard, missing sessions, server-only plan selection and non-cacheable issuance.
- Run OrbitPlans, OrbitAccount and orbit-plan web specs. Check signed-in redemption with gateways off and EPS selection with a mocked sandbox. Open a direct APK link in a signed-out browser and verify plan and months survive sign-in.
- Compare an active and a free test account in the direct APK. Check that a redemption appears in billing with zero amount, then verify reuse on the other platform fails. Confirm automatic backup still requires consent. Confirm the Play build omits the website action and voucher form.
