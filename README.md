# Learning Helper

Learning Helper is a private, bilingual developer knowledge base built with React, Tiptap, ASP.NET Core, Entity Framework Core, and PostgreSQL.

The first working slice includes one-time owner setup, secure cookie authentication, a responsive light/dark application shell, nested categories, tags, topic capture, mixed Persian/English block editing, debounced autosave, optimistic concurrency protection, and recoverable topic archiving.

## Start the development environment

1. Copy `.env.example` to `.env` and replace the database password and owner setup token.
2. Start all services:

   ```bash
   docker compose up --build
   ```

3. Open `http://localhost:5173`, enter the setup token from `.env`, and create the private owner account.

The API is available at `http://localhost:5080`; development OpenAPI JSON is at `/openapi/v1.json`, readiness at `/health/ready`, and liveness at `/health/live`.
PostgreSQL is exposed to host tools on port `5433` by default (override `POSTGRES_PORT` if needed); containers use the standard internal port `5432`.

### Changing the development database password

PostgreSQL reads `POSTGRES_PASSWORD` only when it initializes a new data volume. If you change that value in `.env` after the first start, synchronize the existing database role without deleting any data:

```bash
./scripts/sync-dev-db-password.sh
docker compose up -d api
```

Do not use `docker compose down -v` as a password-reset command: `-v` deletes the development database and attachments.

## Work without Docker

Start PostgreSQL, then run:

```bash
dotnet run --project backend/src/KnowledgeBase.Api --urls http://localhost:5080
cd frontend
npm run dev
```

The development settings use `local-development-token` only when no environment override is provided.

## Validation

```bash
dotnet test backend/KnowledgeBase.sln
cd frontend
npm test
npm run build
npm run test:e2e
```

With the development API running, refresh committed request/response types with `npm run generate:api` from `frontend/`. CI regenerates this file and fails on contract drift.

## Production

See [deployment](docs/deployment.md), [backup and restore](docs/backup-restore.md), and [architecture](docs/architecture.md). Production uses an explicit migration bundle before API startup and never applies migrations silently.
