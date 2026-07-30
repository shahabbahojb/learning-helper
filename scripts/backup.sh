#!/usr/bin/env bash
set -euo pipefail

backup_root="${1:-./backups}"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_dir="${backup_root}/${timestamp}"
mkdir -p "${backup_dir}"

docker compose -f compose.prod.yaml exec -T db pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -Fc > "${backup_dir}/database.dump"
docker compose -f compose.prod.yaml exec -T api tar -C /data -cf - attachments > "${backup_dir}/attachments.tar"

(
  cd "${backup_dir}"
  shasum -a 256 database.dump attachments.tar > SHA256SUMS
  printf '{"schemaVersion":1,"createdAt":"%s"}\n' "${timestamp}" > manifest.json
)

echo "Backup written to ${backup_dir}"
