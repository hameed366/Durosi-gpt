# Durusi — stability update 1.1.0
- Existing identity: navy/gold, five selectable themes, approved PNG app icons; unchanged in this update.
- Preserve local student progress (durusi_v1), lesson content and all user controls; no index.html or backend change.
- Fix stale app shell with network-first navigation; keep last successful public content available offline; scope cache to this app's explicit public shell; never intercept private endpoints or other projects.
- Keep the canonical workspace-based unsigned IPA workflow; legacy duplicate is manual-only and uses the generated workspace and approved icon script.
- Skills applied: architecture (preservation), PWA, auto-debugger, quality-gate, security (cache scope). Tests use simulated service worker; native builds, real-device browser, secure authentication and payment are not verified. Client PIN remains a prototype, not secure authentication.
