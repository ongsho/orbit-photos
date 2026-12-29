#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ORBIT_STORAGE_ENV:?Set the server-only MinIO app env path}"
: "${ORBIT_NODE_IMAGE:?Set a compatible native Node runtime image}"
docker run --rm -i --network orbit-storage_storage --env-file "$ORBIT_STORAGE_ENV" \
  --user "$(id -u):$(id -g)" -v "$PWD:/work:ro" -w /work/server --entrypoint node "$ORBIT_NODE_IMAGE" --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { randomBytes,randomUUID } from 'node:crypto';
import { buffer } from 'node:stream/consumers';
import { S3StorageBackend } from './dist/backends/s3-storage.backend.js';
const env=process.env;
assert.equal(env.IMMICH_S3_ENDPOINT,'http://minio:9000');
assert.equal(env.IMMICH_S3_BUCKET,'orbit-photos');
const s3=new S3StorageBackend({bucket:env.IMMICH_S3_BUCKET,region:env.IMMICH_S3_REGION,
 endpoint:env.IMMICH_S3_ENDPOINT,accessKeyId:env.IMMICH_S3_ACCESS_KEY_ID,secretAccessKey:env.IMMICH_S3_SECRET_ACCESS_KEY,
 presignedUrlExpiry:300,serveMode:'redirect'});
const key='smoke/'+randomUUID()+'.bin';
const bytes=randomBytes(12*1024*1024);
try {
 await s3.put(key,bytes,{contentType:'application/octet-stream'});
 assert.equal((await s3.stat(key)).size,bytes.length);
 assert.ok((await s3.readAll(key)).equals(bytes));
 const partial=await s3.getServeStrategy(key,{proxy:true,range:'bytes=30-99'});
 assert.ok((await buffer(partial.stream)).equals(bytes.subarray(30,100)));
 const {url}=await s3.getServeStrategy(key,{contentType:'application/octet-stream'});
 assert.equal(new URL(url).searchParams.get('X-Amz-Expires'),'300');
 assert.equal((await fetch(url.split('?')[0])).status,403);
 const result=await fetch(url);
 assert.equal(result.status,200);
 assert.ok(Buffer.from(await result.arrayBuffer()).equals(bytes));
 console.log('PASS multipart, byte integrity, private access, 300s signed GET and proxy range');
} finally {
 await s3.delete(key);
 assert.equal(await s3.exists(key),false);
 console.log('PASS deletion');
}
JS
