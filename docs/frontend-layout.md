# Responsive frontend organization

The stylesheet entry point imports separate foundation, public, article, admin, series, breakpoint and final responsive modules. Layouts use fluid gutters, flexible grid tracks and scrollable code/table regions; the website does not rely on hiding page-level overflow.

Target viewport checks: 320, 360, 390, 560, 768, 800, 1024, 1280 and 1440 CSS pixels. At <=1024 the public nav becomes a full-width menu; at <=800 the admin drawer replaces the sidebar; at <=560 cards stack; at <=360 filters and stats stack. Long titles, code lines, unbroken URLs, mobile keyboard/zoom, menu Escape and touch targets are important regression scenarios.

Article code copying is client-side and uses the clipboard API. Series navigation is always available even with older database-configured menus. No external UI dependencies or credential changes were introduced.

A real-browser viewport pass is still required; responsive CSS changes alone do not establish that all possible devices are verified.
