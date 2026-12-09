# Durusi — stability update 1.1.0
- Existing identity: navy/gold, five selectable themes, approved PNG app icons; unchanged in this update.
- Preserve local student progress (durusi_v1), lesson content and all user controls; no index.html or backend change.
- Fix stale app shell with network-first navigation; keep last successful public content available offline; scope cache to this app's explicit public shell; never intercept private endpoints or other projects.
- Keep the canonical workspace-based unsigned IPA workflow; legacy duplicate is manual-only and uses the generated workspace and approved icon script.
- Skills applied: architecture (preservation), PWA, auto-debugger, quality-gate, security (cache scope). Tests use simulated service worker; native builds, real-device browser, secure authentication and payment are not verified. Client PIN remains a prototype, not secure authentication.

## 1.2.0 — Study Atlas
- Keep all five themes, default navy/gold, approved app icons, storage key and lesson editing workflows. Responsive layouts and accessible controls use the existing theme tokens. Add local teacher studio for grade/semester subject navigation, lesson readiness counts, and existing export controls.
- No simulated subscription or messaging claims. Local teacher mode remains non-authenticated; no real payment or secure access is implemented. Do not publish private video URLs in content.json.
- Browser smoke checks use fake data, external network blocked, Chromium/WebKit and five viewport widths. Real iOS/Android, cloud accounts, payment and visual review remain separate gates.

## Durusi Original Design — independent internal interface
Owner concern: similarity to another education app. No competitor screenshots, code, assets or interface text were used in this redesign. Concept: a daily learning journey, an indexed library and numbered learning stations. Preserve existing approved brand, five skins, storage schema, learning tools and local teacher studio. Replace the main card grid with a personal progress strip, schedule rail and library index; replace unit rings with numbered stations and linear progress; give lesson pages a distinct study-stage layout. Use existing licensed/original assets only; provenance and trademark/content checks still required before public commercial release. No legal guarantee of non-infringement. Prior v1.2.0 UI is not merged; this supersedes it on the same review branch. Browser regression and visual review pending.

### Continuation — original schedule, account and training
Weekly itinerary starts today and includes all seven weekdays; per-day add, original two-step delete and local storage retained. Account becomes a personal learning ledger with grouped settings. Training uses numbered options, a progress strip and explicit text feedback while preserving the existing bank and scoring. All changes use existing theme tokens. Expanded smoke checks exercise schedule add/delete, quiz feedback and account on both browsers. Latest tests and visual review pending.

## 1.3.0 — Durusi Pro integration
Owner approved replacing default navy/gold with olive/ivory. Legacy five skins remain optional, with previous skin recorded; one-time visual-only migration retains durusi_v1 and all old fields. Pro night theme included. Six navigation areas and responsive desktop sidebar; integrated local lesson notes, filtered resources, completed practice history. Existing bank is generic practice, not a validated mastery assessment. Notes and results stay local and are included in existing backup; no real AI, cloud accounts, paid access or payment yet. Approved installation icon is unchanged; internal wordmark is provisional. Prior original-design PR remains unmerged; this branch supersedes it. Browser regression and real device/visual gates pending.

## 1.4.0 — Firebase authentication-only pilot
Web project config supplied by owner. Isolated explicit sign-in and password reset, in-memory session, no signup, no cloud student writes, no local role bridge, no billing changes. Existing local features preserved. Draft rules are documentation only; no live deployment. Test offline denial without contacting Firebase. Live auth, roles, data and real devices remain unverified.

## Hameed Math AI Engine v2.3.0 policy
Personality: editorial study-desk; domain education. Pinned private engine source, project policy and fail-closed eight-item release gate. No proprietary engine files are committed to this public repo. Current blockers explicitly recorded; mock Firebase account/role/logout regression and existing browser suite required, alongside actual private engine execution and real-device evidence. No commercial release claimed.

## Firebase isolation correction
Owner reported the prior project also serves another app. Removed active configuration in the unmerged development branch; fail closed before SDK import; provisioning disabled; auth UI disabled until dedicated project config is verified. Existing Google project and users untouched. Tests use a fake isolated config only. Production release remains blocked.

Dedicated Firebase project durusi-gpt configured from owner-provided Web SDK values; previous project rejected, analytics excluded. Live authentication, authorization and release remain blocked until verified.

## Account scope (owner approved)
Exactly three accounts: super_admin, teacher, student. Parent membership and child-linking are out of scope. A parent may pay on a student's behalf when a verified payment flow is implemented; no separate account or data access is implied. Keep any existing records intact and deny retired roles by default.
