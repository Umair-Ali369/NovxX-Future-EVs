## Phase 3 — AI reliability
- Model is now configurable (GROQ_MODEL); switched from preview qwen model to stable openai/gpt-oss-20b
- 15 s timeout, one retry, friendly error messages (no raw errors sent to the browser)
- AI output cleaned: <think> text, markdown, bullets removed; 1-3 validated tips
- Prompt fixed: driving condition bug, "Battery level" label, vehicle type + cost data added,
  "don't invent numbers" rules, inputs whitelisted (prompt-injection safe)
- Weekly summary: safer inputs and stricter prompt (no invented comparisons)
- Frontend: calm "AI unavailable" note with Try again; no stale tips; "AI-generated advice, not a guarantee"
- Calculator labels: "Battery Level", "Full battery charge"