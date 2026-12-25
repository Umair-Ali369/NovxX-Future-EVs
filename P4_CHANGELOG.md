## Phase 4 — Login, access and Dashboard
- Fixed: refreshing a protected page logged the user out (session is now read before first render)
- Fixed: a deleted account's old token crashed the API; now returns a clean 401
- Auth middleware: only accepts HS256 tokens, DB errors no longer log users out
- Password change / reset now invalidates all older login tokens (passwordChangedAt)
- Change password returns a fresh token so the current device stays logged in
- Login tokens last 7 days by default (JWT_EXPIRES_IN to change)
- Login errors no longer expose server error text
- Tested: user A vs B data isolation, register/login/change/delete flows,
  delete account removes calculations, Dashboard numbers match database