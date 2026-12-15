# Publication redesign

The public site now uses a light-first editorial visual system with emerald accents, warm neutral surfaces and distinct dark-mode tokens. Existing saved theme preferences are retained. The home page is a learning library with live series counts and published article cards, not the former terminal illustration.

App.jsx is now a routing shell. Route pages live in src/pages, shared navigation and cards in src/components, and data/metadata behavior in src/hooks. The styling entry point imports feature modules plus a publication-specific visual system. The existing admin functionality, site data, API contracts, series URLs and server rendering routes remain unchanged. Admin adopts the new tokens without rewriting its workflows.

The redesigned public homepage deliberately uses editorial copy and curriculum data rather than the old configurable terminal illustration and hero headline. CMS page content remains available for About, Journey, Contact and optional blog metadata; site identity and newsletter content remain configurable.

Check desktop, tablet and phone layouts, navigation, dark mode, blog filters, series curriculum, article TOC and code copying, assistant conversations, newsletter, and admin editing after deployment. No user records or secrets were changed.
