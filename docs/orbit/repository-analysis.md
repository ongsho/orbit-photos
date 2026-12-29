# Baseline audit

GitHub releases/latest returned [v6.0.1](https://github.com/open-noodle/gallery/releases/tag/v6.0.1), published 2026-12-26. The tag resolves to cfb9f9767c58b2a6ccdb9d9867a928177409fa5e. The default branch was ahead. Gallery layers changes on Immich v4.0.1.

## Repository map

The tag contains 12,629 tracked files. pnpm manages server (Nest), web (SvelteKit), packages (SDK, CLI and plugins), open-api and e2e. gallery-android and gallery-ios are native clients. mobile is the legacy Flutter client. native contains Rust and machine-learning contains Python inference. docker, deployment, install.sh, .github, mise, scripts and tools cover builds, installation, CI and upgrades. branding, i18n, fastlane, design, Template, docs, readme_i18n and specs hold assets, translations, distribution metadata and documentation. Leave iOS and Flutter sources unchanged.

## Trust boundaries

AuthGuard resolves decorated routes. AuthService.authenticate handles sessions, keys and shared links. BaseService.createLoginResponse stores a hash of the random token with device metadata. BaseService.createUser checks uniqueness and first admin, hashes passwords with bcrypt and creates the cluster group. Keep /auth/register for bootstrap. Web initializes the SDK and authManager in routes/+page.ts. Android SessionManager supplies session credentials to ServerConnection. Retain existing session and access checks.

AssetMediaService.uploadAsset receives multipart and GalleryRawUploadService body uploads. requireQuota skips null and compares sizes against a request snapshot. Zero blocks positive sizes but cannot express authorization. UserService updates usage on AssetCreate after persistence. AssetUploadRepository.create increments usage while inserting asset_upload. Completion deletes the pending row and inserts asset, cancellation decrements usage. Stale cleanup already exists. An atomic increment alone cannot protect a prior check.

Other writes include LibraryService.createAll imports, MetadataService embedded motion extraction and AssetService.copy (inspect related data before granting copy). Check shared-link principals, API keys, album contributions and bulk-upload-check separately. S3StorageBackend signs GetObject requests. No public signed PUT endpoint found. StorageService.backendFor also supports absolute disk paths. Verify Google import clients and derived media in integration tests.

## Android

MainActivity and MainViewModel restore session and navigation. AppContent selects ConnectScreen or the signed-in UI. AndroidDeviceLibrary queries primary-volume MediaStore. DeviceIndex maintains DeviceRows and DeviceCatalog reports buckets with account choices. DeviceAlbumsPage lists accessible buckets. MainTimeline.DEVICE and COPIES use SHOWN_ALBUMS (selected or non-excluded camera). Removing only the display predicate would leave duplicate suppression inconsistent. ScopeTimelines handles separate album and locked views. UI Timeline renders the index. BackupService and BackupJobService delegate work to the backup engine. BackupServer.check sends checksums before upload, so blocking file POST alone leaks data.

## License

Keep LICENSE, original notices and third-party attributions. Under AGPLv3 sections 5, 6 and 13, mark modifications and provide corresponding source including build scripts for the distributed and network versions. Publish the exact deployed revision and verify anonymous access before launch. Review trademarks and bundled dependencies separately.
