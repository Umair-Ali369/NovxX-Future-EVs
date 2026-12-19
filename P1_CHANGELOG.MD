## Phase 1: confirmed bug fixes

### Fixed
- Contact form saved the message type instead of the message; validation and sender address corrected
- Efficiency rating now measures driving conditions, not battery level (also fixes Dashboard Performance Score)
- Dashboard loads only the 10 newest records; totals and averages computed in MongoDB
- Dashboard can only return the logged-in user's data
- Dashboard shows 0°C correctly
- AI weekly summary cache is cleared on logout and expired sessions
- AI panel label shows "AI-generated" instead of a model name
- robots.txt renamed to lowercase and /account blocked

### Security
- Updated mongoose, axios, react-router-dom (0 production vulnerabilities)
- Backend .gitignore now ignores node_modules; frontend .gitignore ignores .env

### Cleanup
- Removed unused packages: leaflet, react-leaflet, framer-motion, lodash.debounce, react-toastify
- Removed dead Backend/Routes/aiRoutes.js
- Added .env.example for backend and frontend