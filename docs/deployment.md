# Production deployment

## Prerequisites

- A Linux VM with Docker Engine and the Compose plugin.
- A DNS record pointing `APP_DOMAIN` to the VM.
- Ports 80 and 443 open to Caddy. PostgreSQL and the API are not published publicly.

## Deploy

1. Copy `.env.example` to `.env` and set long, unique values. Restrict the file to the deployment owner.
2. Run `docker compose -f compose.prod.yaml up -d --build`.
3. The one-shot `migrate` container applies checked-in migrations. The API starts only after it succeeds.
4. Visit the configured HTTPS domain and complete owner setup once. Rotate or remove `OWNER_SETUP_TOKEN` afterward; setup remains disabled because an owner exists.
5. Confirm `/health/ready` through the public origin.

Caddy obtains and renews HTTPS certificates automatically for a valid public domain. Keep Docker, base images, and application dependencies patched, and rehearse restore procedures before upgrades.

## Owner password recovery

Recovery remains a local administrative operation; it does not enable a public reset endpoint. Run this from the deployment directory, substituting the owner email and a new policy-compliant password:

```bash
docker compose -f compose.prod.yaml exec \
  -e OWNER_RESET_EMAIL=owner@example.com \
  -e OWNER_RESET_PASSWORD='replace-with-a-new-private-password' \
  api dotnet KnowledgeBase.Api.dll reset-owner-password
```

The command clears any current account lockout after a successful reset. Remove the command from shell history when your environment records sensitive assignments.
