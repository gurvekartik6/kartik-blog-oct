# Production setup and verification

- Google Search Console: verify domain ownership using the TXT record generated in the owner's Search Console account, then submit https://www.kartik-gurve.blog/sitemap.xml. Do not use a guessed token.
- Verify the Vercel project root is apps/web. Confirm an existing article is HTTP 200 with content and metadata before JavaScript, and a missing slug returns HTTP 404. Check robots.txt, sitemap.xml and rss.xml.
- Verify backend /api/health returns HTTP 200 and database=connected. Check Render API and newsletter worker deployment logs.
- Analytics: the admin overview shows aggregated page views, top pages and sampled mean LCP, CLS and TTFB. These are not unique visitors or Core Web Vitals percentiles. Data expires after 90 days. No IP, user identifier, full URL, email, referrer, or question is written into analytics records. Honor applicable consent requirements and disclose collection.
- MFA: provision a random RFC 6238 base32 authenticator secret privately on the backend and in the administrator's authenticator. Set ADMIN_TOTP_SECRET only after confirming enrollment; keep a securely stored recovery procedure and access to hosting. The secret is not stored in Git. Remove the setting only via authorized infrastructure recovery if necessary.
- Backup: enable encrypted automatic MongoDB backups on the database provider. Include uploaded media and environment configuration in separate encrypted backup storage. Test a restore into a disposable database, never production. See scripts/backup-mongodb.sh for a local restricted archive.
- Newsletter: verify SMTP/Resend sender, Redis, worker health and test delivery using an authorized test account; do not send a bulk campaign just to test.
- Dependency audit: keep the CI gate enabled. Upgrade affected packages and regenerate package-lock.json with npm; test major-version migrations before deploying. Do not use npm audit fix --force blindly.
- Real-user validation: test desktop/mobile navigation, login/logout, publishing, search, comments, newsletter and AI in a staging environment.

- AI vector retrieval: set AI_VECTOR_ENABLED=true and a supported GEMINI_EMBEDDING_MODEL, then run npm run reindex-ai -w apps/api in a secured backend environment. The optional exact cosine search scans up to 1200 stored chunks; published source versions are checked before use. Monitor provider quotas and reindex after model changes. Text search remains the fallback. Streaming supports older JSON-only API deployments.
- Media: configure Cloudinary server-side credentials. Set REQUIRE_PERSISTENT_MEDIA=true only after verifying a new upload. Existing local images are not migrated or deleted automatically. Back up and migrate them separately.
- Same-origin proxy: set VITE_API_PROXY=true on Vercel only after verifying the backend rewrite and login/logout. The frontend retains its direct API fallback by default.

- Production smoke workflow performs only read-only HTTP requests. A run immediately after a push may observe the previous deployment; rerun after both hosts finish deploying. The existing security audit remains a hard CI gate.
