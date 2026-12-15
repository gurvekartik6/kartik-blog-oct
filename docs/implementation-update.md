# Consolidated implementation

This commit adds administrator session revocation and password changes, strict CSRF headers, administrator activity and error views, aggregate AI usage, opt-in on-device chat persistence and management, generation stop/regeneration, durable background embedding retries, new analytics samples and referrals, date filters and CSV export, Cloudinary responsive images and local media migration, public-page HTML/metadata rendering, SEO editor suggestions, query indexes and newsletter retry race protection.

Media migration: run from apps/api with node src/scripts/migrateMedia.js for a dry run; use --apply only after backups and Cloudinary configuration. Legacy upload URLs redirect to the new location. Local files are intentionally retained. A missing original cannot be migrated.

Analytics counts are anonymous aggregate events, not unique users. Referral reporting is limited to coarse source categories. INP is an approximation using supported browser event timing. Percentiles use MongoDB approximate percentile aggregation with a bounded sample fallback. Conversation history is optional and stored only in the browser. Error records exclude request bodies and sensitive headers.

Still outstanding: regenerate dependency manifests and lockfile with the patched MongoDB/Mongoose versions and validate all major migrations; encrypted scheduled backups to a configured durable destination; Redis distributed cache; safe media orphan cleanup; full automatic internal linking beyond existing related article links; in-portal MFA enrollment/recovery. No deployment or provider secrets are changed in this commit.
