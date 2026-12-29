# Database design

Keep user, session, asset, asset_exif, asset_upload and album authoritative for their existing purposes. Use the Gallery Kysely migration ledger and UTC timestamptz. Plan prices are integer minor units. One GB means 1,000,000,000 bytes. Never round a byte limit to GiB before enforcing it.

Free is the fallback for new accounts without a current grant. Reject deployment over existing accounts until there is an approved mapping. For a migration, freeze writes, export current grants and measured original sizes, resolve unlimited accounts explicitly, seed subscriptions and reconcile pending transfers before reopening writes. Preserve assets on expiry. Expired users keep authorized reads.

Serialize reservations per owner. Use the server-generated asset UUID as the unique transfer reference. Verify actual bytes before settlement. Count pending bytes against availability. Deletion frees capacity. A downgrade below current usage prevents further uploads.

Keep the future payment ledger separate from entitlements. Record provider events append-only with a unique provider event ID. Store exact currency, amount and plan snapshot. Activate the grant and record its event in one transaction.

## Implemented objects

orbit_plan and orbit_price hold plan metadata and 1, 3 and 12 month prices. orbit_subscription has one row per owner. orbit_access computes the current readout and treats inactive, disabled and expired grants as Free. orbit_reservation is the original-byte ledger. orbit_check serializes competing additions on the owner row. A deferred trigger distinguishes pending upload cancellation from successful promotion. Existing resumable stale cleanup deletes pending rows. File transfer and object storage are separate transactions. A process crash after asset insertion requires reconciliation before releasing that reservation.

orbit_checkout stores the server order, environment, provider and external reference. orbit_receipt preserves price and plan snapshots and rejects UPDATE and DELETE. Financial identifiers are retained separately from user deletion. Confirm an appropriate retention policy before launch. orbit_throttle and orbit_challenge hold abuse counters and pending requests. The migration refuses an existing user table with rows. The down migration refuses populated financial and reservation tables.
