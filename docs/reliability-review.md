# Targeted reliability review

Repository inventory and priority source paths reviewed: homepage/layout, request cache, assistant, vector indexing, maintenance, startup, analytics, and public data loading. Not an exhaustive security audit or real-browser regression test.

- Removed the homepage signature and reduced hero space.
- Limited reference context to 12,000 characters, ranked excerpts, bounded recent history, parallel lookups and optional 2.5-second semantic search deadline. Reduced scan size trades some recall for speed.
- Gemini deadline 45 seconds, browser deadline 75 seconds, max output 1200 tokens, low thinking for the currently configured Gemini 3.8 Flash only. Transient failures before streaming begins may return explicitly labeled article references instead of generated answers.
- Throttled background indexing, stopped analytics mutations from flushing public browser caches, corrected code-label regex, throttled scroll updates, cancelled stale fetches and guarded against double submission.
- All API source files are checked for syntax; new context tests cover bounded retrieval and reference fallback.
- Unresolved: dependency audit findings, actual Gemini provider latency, browser regression testing and free Render cold starts. No secrets, content records, newsletter state or personal journal identity changed.
