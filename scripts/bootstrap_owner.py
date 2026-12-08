"""Owner-run only. Requires firebase-admin and authorized Google ADC.
Never distribute credentials or run from a client. Default: inspect without writing.
"""
import argparse
PROJECT = None  # Set only to the newly approved, dedicated Firebase project.
if not PROJECT or PROJECT == "durusi-8ad89":
    raise SystemExit("BLOCKED: a dedicated Durusi project is required. No Firebase request made.")
import firebase_admin
from firebase_admin import auth
p = argparse.ArgumentParser()
p.add_argument("--uid", required=True)
p.add_argument("--confirm-uid", help="Required for writes; re-enter exact target UID")
p.add_argument("--apply", action="store_true")
a = p.parse_args()
if a.apply and a.confirm_uid != a.uid:
    p.error("Write requires --confirm-uid matching --uid")
app = firebase_admin.initialize_app(options={"projectId": PROJECT})
u = auth.get_user(a.uid, app=app)
if u.disabled or not u.email or not u.email_verified:
    raise SystemExit("Stop: target must be an enabled account with verified email.")
print("Project:", PROJECT, "UID:", u.uid, "Email:", u.email)
claims = dict(u.custom_claims or {})
print("Current Durusi role:", claims.get("durusiRole", "(none)"))
if claims.get("durusiRole") not in (None, "super_admin"):
    raise SystemExit("Stop: account already has a different Durusi role. Review manually.")
if not a.apply:
    print("Dry run only; no change made.")
elif claims.get("durusiRole") == "super_admin":
    print("Already assigned; no change made.")
else:
    # Preserve all existing unrelated claims.
    claims["durusiRole"] = "super_admin"
    auth.set_custom_user_claims(u.uid, claims, app=app)
    print("Role assigned. Sign out and back in to refresh the token.")
