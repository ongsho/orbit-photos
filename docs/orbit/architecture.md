# Orbit Photos architecture

Use the existing reverse proxy, SvelteKit client, Nest API and workers, Redis queues and PostgreSQL. Android local reads depend on an authenticated session and OS access. Explicit backup selection and a fresh positive server decision are separate prerequisites for sending local information. Billing never changes MediaStore files.

One private B2 bucket serves one installation. Keep credentials in the backend environment. Use the existing ownership checks before short-lived GET redirects. Restrict the B2 application key to this bucket. Never cache signed redirects at a shared proxy. Keep disk staging available for interrupted transfers. See server/src/gallery/dtos/env.dto.ts and server/src/backends/s3-storage.backend.ts.

Production checklist includes TLS, private database and Redis networks, SMTP, verified payment settlement, encrypted backups, restore drills, B2 lifecycle configuration and an anonymous source-download check. Never expose a fresh administrator setup to public traffic.
