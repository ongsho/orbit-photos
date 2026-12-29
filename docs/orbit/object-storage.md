# Orbit storage testing and B2 cutover

## Preview on server2

The preview uses the existing S3 backend with a private MinIO bucket called `orbit-photos` and the application proxy for downloads. MinIO stores data on server2. This setup provides no off-site redundancy. Only applications on the internal Docker network can reach the MinIO ports. No console or object endpoint is published.

The Compose file is `docker/orbit.minio.yml`. Its persistent volume is `orbit-storage_objects`. Keep it and the database together when taking a backup. The application services `web` and `worker` in the server2 preview Compose project join `orbit-storage_storage` in addition to their default network. Their environment comes from a mode 0600 file outside Git. The worker generates previews and thumbnails.

Run from the repository root on server2 with the already provisioned environment files.

```sh
export ORBIT_MINIO_ENV="$HOME/.config/orbit-preview/minio.env"
docker compose -f docker/orbit.minio.yml up -d
export ORBIT_STORAGE_ENV="$HOME/.config/orbit-preview/storage.env"
export ORBIT_NODE_IMAGE=orbit-native:cfb9
bash scripts/orbit-minio-smoke.sh
bash scripts/orbit-test.sh
```

For a fresh instance generate independent random values for MINIO_ROOT_USER and MINIO_ROOT_PASSWORD in the private MinIO environment. Use a MinIO client attached to the internal network to create the bucket, leave anonymous access disabled and issue an application access key restricted by `docker/orbit.minio-policy.json`. The client used for preview was `cgr.dev/chainguard/minio-client@sha256:31060ebf52ac41f863f5f0ea4797dd8c6e29521b074f174b29ca98aaf2852278`. Only MinIO and its provisioning client need root credentials. The smoke test uses the compiled backend in server/dist and the restricted application key. It writes a random 12 MiB object under smoke/, checks exact bytes, range access, anonymous denial, temporary signed access and deletion.

The separate database tests use an ephemeral PostgreSQL container. Run them only against the supplied test socket. They cover Free denial, concurrent reservations, plan lookup for multiple owners, settlement, expiry and cleanup.

## Server-only application settings

```dotenv
IMMICH_STORAGE_BACKEND=s3
IMMICH_S3_BUCKET=orbit-photos
IMMICH_S3_REGION=us-east-1
IMMICH_S3_ENDPOINT=http://minio:9000
IMMICH_S3_ACCESS_KEY_ID=<bucket-restricted-id>
IMMICH_S3_SECRET_ACCESS_KEY=<bucket-restricted-secret>
IMMICH_S3_SERVE_MODE=proxy
IMMICH_S3_PRESIGNED_URL_EXPIRY=300
```

The preview override sets the backend explicitly because Compose environment entries override env_file. Confirm the selected backend and serve mode in each process without printing its environment or secrets. Restart both services on configuration changes.

## Moving to Backblaze B2

1. Create a single private B2 bucket and a restricted application key. Obtain the actual HTTPS S3 endpoint and region for this bucket. Keep the credentials on server2.
2. Pause writes and background moves. Back up PostgreSQL, the local media directory and MinIO. Inventory all object keys and sizes, including originals, previews and thumbnails. Changing the endpoint alone does not transfer data.
3. Copy the objects to the new private bucket with identical keys. Verify counts, byte lengths and content hashes. Retain the old bucket for rollback. Check version retention before enabling cleanup.
4. In the application env replace endpoint, region, bucket and key pair together. Leave proxy mode on for the first verification. Test redirect mode separately if appropriate. Leave MinIO root credentials isolated. Recreate the API and worker with the same destination.
5. Before reopening writes, verify previously uploaded photos, thumbnails, byte-range video reads, a new paid upload, duplicate handling, Free denial and cross-user denial. Confirm that the quota still comes from PostgreSQL. The MinIO smoke script intentionally rejects other endpoints.
6. If checks fail, freeze writes, reconcile any newly created objects, restore the previous application settings and verify the original bucket before resuming service. Do not delete either data set as part of a test.

## Package rules

Use /admin/orbit for paid package settings. /admin/users and /account/storage show the effective package. Updates to an enabled plan currently affect all subscribers to it. An expired, canceled or disabled plan falls back to Free. Retained usage can exceed a downgraded limit. A limit of zero never grants permission to upload.

Demo subscriptions are time-limited grants for test accounts. They have no checkout events or sales receipts. Existing customer accounts are excluded. Do not publish demo passwords or session tokens.

## Preview validation

The preview has a separate worker for metadata, thumbnails and previews. No ML server is configured. Both services explicitly use `IMMICH_CONFIG_MACHINE_LEARNING_ENABLED=false` because OCR, face detection and smart search requests otherwise fail. Re-enable these only with a reachable ML service and review failed jobs before retrying. The upstream database drift checker reports Orbit-specific functions and constraints. Keep the Orbit migrations and ledger intact.

With four separate demo users, verify /users/me, /server/storage and /orbit/entitlements under /api. Confirm Free rejects multipart uploads with 403. For each paid plan, upload one sample, download the identical bytes, repeat the upload and verify usage counts the file once. Check that thumbnail and preview reads succeed for its owner, and that another account cannot download the original. Verify all four /account/storage pages in isolated sessions. Sign out after each test.
