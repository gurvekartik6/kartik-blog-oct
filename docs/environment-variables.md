# Environment variables

## Vercel (public frontend configuration)
- VITE_API_URL=https://kartik-blog-oct.onrender.com
- VITE_API_PROXY=false (enable only after testing same-origin login and routing)

## Render (backend and worker)
Preserve existing credentials; enter real values privately in the Render dashboard. Never put backend credentials into VITE_* variables or Git.

Required existing configuration: NODE_ENV=production; PORT=4000 or host-managed PORT; CLIENT_URL=https://www.kartik-gurve.blog; API_URL=https://kartik-blog-oct.onrender.com; CORS_ORIGINS=https://www.kartik-gurve.blog; MONGODB_URI; REDIS_URL; SESSION_SECRET (32+ characters); ADMIN_EMAIL; ADMIN_PASSWORD (12+ characters).

AI: GEMINI_API_KEY, GEMINI_MODEL (supported by your account), GEMINI_EMBEDDING_MODEL=gemini-embedding-001 if supported, AI_VECTOR_ENABLED=false until reindexing is ready.

Mail: RESEND_API_KEY, EMAIL_FROM, SMTP_HOST, SMTP_PORT=587 (or provider port), SMTP_USER, SMTP_PASS, NEWSLETTER_QUEUE_ENABLED=false until the worker is verified. Use a configured SMTP or Resend provider; don't replace existing credentials.

Media: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, REQUIRE_PERSISTENT_MEDIA=false until upload is verified.

MFA: ADMIN_TOTP_SECRET (empty until private authenticator enrollment is ready). Do not set a placeholder secret.

Google Search Console domain verification uses a TXT record from the owner account. Never guess the record.

Do not add dummy required secrets to a live Render service because environment changes may trigger deployment. Optional features should remain disabled until configured.
