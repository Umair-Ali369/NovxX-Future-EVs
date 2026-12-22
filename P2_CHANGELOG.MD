## Phase 2 — EV Calculator upgrade
- Range now uses real multipliers (condition, style, terrain, vehicle, temperature, AC, weight), capped at 110% of rated range
- Energy consumption no longer depends on battery % (0% battery no longer shows 0)
- Warning for unrealistic battery size (outside 8–35 kWh/100km)
- Cost comparison vs petrol (per 100 km, per km, full charge, monthly saving)
- Editable default prices via env vars; new GET /ev/api/prices
- Optional price inputs with validation
- "How this was calculated" box, warnings box, estimate note
- Smart Insights classification fixed; passengers/reset/validation fixed