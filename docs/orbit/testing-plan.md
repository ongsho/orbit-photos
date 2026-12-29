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
