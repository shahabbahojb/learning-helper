#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f .env ]]; then
  echo "Missing .env. Copy .env.example to .env first."
  exit 1
fi

if ! docker compose ps --status running --services | grep -qx db; then
  echo "The development database is not running. Start it with: docker compose up -d db"
  exit 1
fi

docker compose exec -T db sh -c \
  'psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set=role_name="$POSTGRES_USER" --set=new_password="$POSTGRES_PASSWORD"' \
  < scripts/sync-dev-db-password.sql

echo "The PostgreSQL role now uses POSTGRES_PASSWORD from .env."
echo "Restart the API with: docker compose up -d api"
