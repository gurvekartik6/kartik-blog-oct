#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${MONGODB_URI:?Set MONGODB_URI in the environment}"
: "${BACKUP_DIR:?Set BACKUP_DIR to a private directory outside the repository}"
mkdir -p "$BACKUP_DIR"
archive="$BACKUP_DIR/blog-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"
if ! mongodump --uri="$MONGODB_URI" --archive="$archive" --gzip; then
  rm -f "$archive"
  exit 1
fi
chmod 600 "$archive"
printf 'Backup created: %s\nEncrypt and transfer to protected storage; verify restore separately.\n' "$archive"
