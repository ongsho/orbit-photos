#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../server"
socket=$(mktemp -d)
export ORBIT_TEST_SOCKET="$socket"
# Start as the invoking user to keep the Unix socket private.
id=$(docker run -d --rm --network none --user "$(id -u):$(id -g)" -e POSTGRES_HOST_AUTH_METHOD=trust -e PGDATA=/tmp/data -v "$socket:/var/run/postgresql" postgres:16 postgres -c unix_socket_directories=/var/run/postgresql)
trap 'docker stop "$id" >/dev/null; rmdir "$socket"' EXIT
for attempt in {1..45}; do
 if docker exec "$id" test -f /tmp/data/postmaster.pid && docker exec "$id" pg_isready -h /var/run/postgresql -U postgres >/dev/null; then break; fi
 sleep 1
done
docker exec "$id" pg_isready -h /var/run/postgresql -U postgres
pnpm test --run src/gallery/repositories/orbit.integration.spec.ts src/gallery/repositories/orbit-gateways.spec.ts
