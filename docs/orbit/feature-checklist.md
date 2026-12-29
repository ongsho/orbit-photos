# Release checklist

- [x] Fork and stable release pin
- [x] Trace authentication, timeline selection, upload and quota paths
- [ ] Verify first-admin lockout, abuse limits, verification and recovery through real SMTP
- [ ] Verify every upload path and abandoned reservation cleanup on the full schema
- [ ] Complete checkout, refunds, invoices, promotions and subscription administration
- [ ] Validate Android partial access, removable volumes, offline use, consent and logout on devices
- [ ] Review all public, account, admin, email and sharing surfaces in English and Bangla
- [ ] Verify distribution policies, production links, signed APK and exact source archive
- [ ] Test B2 retries, reconciliation, retention, rollback and service monitoring

## Branch implementation

- [x] Free, Lite, Standard and Pro prices and decimal quotas in PostgreSQL
- [x] Web-only gateway adapters with disabled defaults, admin settlement and receipt history
- [x] Separate Android display and selection queries and require entitlement before backup probes
- [x] Test quota contention, overflow, cancellation, expiration and immutable receipts in an isolated database
- [x] Test payment response handling using mock HTTP responses
- [ ] Verify actual bKash, EPS and SSLCommerz contracts using assigned merchant credentials
- [ ] Complete automated orphan reconciliation, refunds and retention
- [ ] Resolve Google Play review, translations, trademarks, all remaining brand surfaces and policy text
- [ ] Validate the registration and payment experience in real browsers and on physical Android devices
