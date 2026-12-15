# Email transport and recovery

Set EMAIL_PROVIDER=resend on free Render, or leave auto (default), which prefers Resend if its key and sender are configured. Explicit smtp selects SMTP only. No fallback after a send attempt; credentials never appear in health responses. Health shows selection and configuration, not provider connectivity.

Resend requests have a 10-second HTTP deadline. Newsletter sends use a stable per-delivery idempotency key (provider deduplication is limited to its retention window), atomic recipient claims and a campaign batch lease. Known rejection HTTP status codes and SMTP authentication/envelope errors are distinguished from ambiguous timeout/network/conflict/server failures. Logs contain controlled codes and status numbers, not raw provider text, keys, recipients or bodies.

Reports show error codes and eligible recovery counts. After a successful administrator test, open a failed manual campaign Report and Requeue rejected messages, then Resume separately. Only explicit retryable rejections without accepted provider IDs and with fewer than three attempts qualify; prior uncertain, accepted, suppressed, or legacy generic failed records are excluded. Recovered campaigns are unscheduled and require a separate Resume action. Existing uncertain records must be reconciled manually with provider evidence. No historical records or credentials are changed and no email is sent by deploying this code.

Production testing still requires actual provider credentials and an administrator-only test message. Provider reports require read permission. This change applies to the API/manual scheduler; the older standalone worker is not used for these broadcasts.
