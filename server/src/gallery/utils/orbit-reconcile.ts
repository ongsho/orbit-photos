import type { OrbitRepository } from 'src/gallery/repositories/orbit.repository.js';
import { storageBackends } from 'src/gallery/utils/storage-backends.js';
import type { LoggingRepository } from 'src/repositories/logging.repository.js';

export function compareInventory(
  expected: { path: string; bytes: string | null }[],
  objects: { key: string; size: number }[],
) {
  const remaining = new Map(objects.map((o) => [o.key, o.size]));
  let missing = 0,
    wrongSize = 0;
  for (const file of expected) {
    const size = remaining.get(file.path);
    if (size === undefined) missing++;
    else if (file.bytes !== null && Number(file.bytes) !== size) wrongSize++;
    remaining.delete(file.path);
  }
  return { missing, wrongSize, untracked: remaining.size };
}

// Report only. A concurrent storage-template move can appear as an orphan until the next scan.
export async function reconcileOrbit(repo: OrbitRepository, logger: LoggingRepository) {
  try {
    await repo.staleReservations();
    if (
      process.env.ORBIT_RECONCILE_S3 !== 'true' ||
      storageBackends.writeBackendType !== 's3' ||
      !storageBackends.s3Backend
    )
      return;
    const backend = storageBackends.s3Backend;
    const result = compareInventory(await repo.originals(), [
      ...(await backend.list('upload/')),
      ...(await backend.list('library/')),
    ]);
    const message = 'Orbit original inventory ' + JSON.stringify(result);
    if (result.missing || result.wrongSize || result.untracked) logger.warn(message);
    else logger.log(message);
  } catch {
    logger.error('Orbit reconciliation failed. Check database and bucket access.');
  }
}
