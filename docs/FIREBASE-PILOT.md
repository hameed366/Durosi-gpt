# Firebase pilot — 1.4.0
Project ID durusi-8ad89; public Web SDK configuration supplied by owner. Use current pinned official modular CDN SDK 13.4.0. Lazy load only on explicit sign-in/reset. No Analytics, Storage, Firestore or third-party login in this phase. Temporary in-memory auth session; no client registration, no student data upload, no use of the existing client PIN for authorization. Existing local profiles remain completely separate. No administrative SDK or credentials in repository. No billing change.
## Owner console steps
1. Verify this project belongs solely to Durusi and review existing users and security rules. Do not overwrite existing data.
2. Authentication > Sign-in method > Email/Password > Enable (if already enabled, leave it). Review password policy and email enumeration protection.
3. Authentication > Users > Add user: create one adult-owned test account using a unique password. Do not send credentials in chat. No real student accounts.
4. Authentication > Settings > Authorized domains: add hameed366.github.io if absent. Authorization is not hosting. Native app login is not validated.
5. After PR checks and explicit approval, publish pilot and test login/logout/password reset yourself. Browser CI uses fake SDK modules; it cannot prove live configuration.
6. Before enabling Firestore, review current collections and rules; keep existing project untouched. Draft rules under docs/firestore-pilot.rules are deny-by-default with own profile get only. Do not publish them blindly. Use emulator authorization tests including unauthenticated and cross-user denial before adding writes.
## Next security gates
- Server-administered role assignments (teacher/admin/guardian), consent and linked children. Never accept roles supplied from localStorage or an editable client field.
- Define per-user private data model, access control, data minimization, retention and deletion; test cross-account separation before any student migration.
- Separate staging and production projects; restrict API key to required services and permitted origins where supported; monitor authentication abuse and quotas. No private keys in GitHub; no automatic deployments of security rules.
- WebView/native builds, password reset flow and accessibility on real hardware; review privacy notice before commercial activation.
Official docs: https://firebase.google.com/docs/auth/web/password-auth ; https://firebase.google.com/docs/firestore/security/rules-conditions ; https://firebase.google.com/docs/web/alt-setup

## Owner role groundwork
Namespaced custom claim `durusiRole` allows UI recognition of `super_admin`, `teacher`, `student`, `guardian`; unassigned users get no role. The visible owner panel is explicitly a preview, not a privileged management API. Existing Firestore deny-by-default draft remains unchanged; no role grants from browser/local storage. `scripts/bootstrap_owner.py` is an owner-run dry-run-first helper, requires authorized Application Default Credentials, enabled email-verified Firebase user, exact UID confirmation, explicit --apply and project durusi-8ad89. It preserves unrelated claims and refuses a different existing role. No account has been assigned by this change. Review email ownership before applying, use least privilege, no credential files in GitHub. Live role enforcement in backend and emulator authorization tests are still required. https://firebase.google.com/docs/auth/admin/custom-claims
