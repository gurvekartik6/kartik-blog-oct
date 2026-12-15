# Encrypted backup and restore drill

Install MongoDB Database Tools, age and Python 3 on a trusted backup machine. Keep the age private identity offline and put only the public recipient key in AGE_RECIPIENTS_FILE. Run scripts/backup-mongodb.sh with MONGODB_URI, AGE_RECIPIENTS_FILE and BACKUP_DIR set in a protected environment; BACKUP_DIR must be private persistent storage outside Git. The script streams the dump into encryption without storing a plaintext archive. Schedule it on that machine, monitor failures, and copy encrypted archives to independent protected storage.

Restore drills must use an isolated test MongoDB instance and decrypt via age into mongorestore --archive --gzip. Restrict and remap namespaces using --nsInclude, --nsFrom and --nsTo. Never use --drop or restore to the production service for a drill. Compare collection counts, indexes and representative article rendering. Do not restore live login sessions as part of recovery.

No production backup, storage provisioning, scheduling or restore drill has been executed by this change. Protect subscriber data and credentials.
