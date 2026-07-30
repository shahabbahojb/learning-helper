# Backup and restore

Knowledge Helper data consists of PostgreSQL records and the private attachment volume. Back them up together during a quiet period.

```bash
set -a
source .env
set +a
scripts/backup.sh
```

Each backup contains a PostgreSQL custom-format dump, the attachment tree, a versioned manifest, and SHA-256 checksums. Store copies off the VM using encrypted storage.

Restore replaces current data and therefore requires typing `RESTORE`:

```bash
scripts/restore.sh backups/20260729T180000Z
```

The restore script verifies checksums, stops write-serving containers, recreates the database, replaces attachments, and restarts the application. Afterward, sign in, open several topics, download an attachment, and check `/health/ready`.
