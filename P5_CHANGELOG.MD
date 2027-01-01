## Phase 5 — Deployment (2026-12-31)

### Added
- MongoDB Atlas cluster (M0, Singapore) with a limited-access app user
- Backend live on Vercel: https://novxx-api.vercel.app
- Frontend live on Vercel: https://novxx-future-evs.vercel.app
- Password-reset and contact emails sent through Gmail SMTP (nodemailer), no domain needed
- `Config/mailer.js` shared mail helper

### Changed
- CORS allows the production frontend origin
- Frontend defaults to the production API URL in production builds
- MongoDB connection is cached, retried, and awaited per request (serverless-safe)
- Forgot-password emails are normalised (trim + lowercase); reset link falls back to the production frontend URL
- Auth rate limit raised for shared mobile IPs
- Production uses its own JWT secret and env variables

### Removed
- Resend dependency use (RESEND_API_KEY, EMAIL_FROM no longer needed)

### Fixed
- Register 500 error (MongoDB buffering timeout on serverless)
- Reset link showing "undefined" (FRONTEND_URL missing in Production)

### Known limits
- Rate limiter is in-memory, so it is weak on serverless
- Gmail sending limit is about 500 emails/day
- Vercel Hobby plan is non-commercial use only
- First request after idle can be slow (cold start)