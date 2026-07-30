#!/usr/bin/env bash
set -euo pipefail

backup_dir="${1:?Usage: scripts/restore.sh BACKUP_DIRECTORY}"
test -f "${backup_dir}/database.dump"
test -f "${backup_dir}/attachments.tar"

echo "This replaces the current database and attachment volume. Type RESTORE to continue:"
read -r confirmation
test "${confirmation}" = "RESTORE" || { echo "Restore cancelled."; exit 1; }

(
  cd "${backup_dir}"
  shasum -a 256 -c SHA256SUMS
)

docker compose -f compose.prod.yaml stop api frontend
docker compose -f compose.prod.yaml exec -T db dropdb -U "${POSTGRES_USER}" --if-exists "${POSTGRES_DB}"
docker compose -f compose.prod.yaml exec -T db createdb -U "${POSTGRES_USER}" "${POSTGRES_DB}"
docker compose -f compose.prod.yaml exec -T db pg_restore -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --clean --if-exists < "${backup_dir}/database.dump"
docker compose -f compose.prod.yaml run --rm --entrypoint sh api -c 'rm -rf /data/attachments/* && tar -C /data -xf -' < "${backup_dir}/attachments.tar"
docker compose -f compose.prod.yaml up -d api frontend
echo "Restore completed. Verify the health endpoint and sign in."
