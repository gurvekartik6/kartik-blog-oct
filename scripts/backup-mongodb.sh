#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${MONGODB_URI:?Set MONGODB_URI in the environment}"
: "${BACKUP_DIR:?Set BACKUP_DIR to protected storage outside the repository}"
: "${AGE_RECIPIENTS_FILE:?Set AGE_RECIPIENTS_FILE to public age recipient keys}"
for cmd in mongodump age python3; do command -v "$cmd" >/dev/null || { echo "Required tool missing: $cmd" >&2; exit 1; }; done
test -r "$AGE_RECIPIENTS_FILE"
mkdir -p "$BACKUP_DIR"
config=$(mktemp)
target="$BACKUP_DIR/blog-$(date -u +%Y%m%dT%H%M%SZ).archive.gz.age"
temporary=$(mktemp "$BACKUP_DIR/.backup.XXXXXXXX")
trap 'rm -f "$config" "$temporary"' EXIT
python3 -c 'import os,json,sys; json.dump({"uri":os.environ["MONGODB_URI"]},open(sys.argv[1],"w"))' "$config"
mongodump --config="$config" --archive --gzip | age -R "$AGE_RECIPIENTS_FILE" > "$temporary"
test -s "$temporary"
chmod 600 "$temporary"
test ! -e "$target" || { echo "Backup destination already exists." >&2; exit 1; }
mv "$temporary" "$target"
printf 'Encrypted backup created: %s\n' "$target"
