---
trigger: glob
globs: "src/**/*coup*, src/**/*Coup*, supabase/**"
---

# Coup (`الانقلاب`) — Scoped Rules & Locked Invariants

These rules apply strictly to all Coup (`الانقلاب`) frontend, data, and Supabase files. They extend `GEMINI.md` and must not be violated.

1. **Capacity & Format:**
   - **2–10 players**, free-for-all (no teams).
   - Last player with at least 1 unrevealed influence card wins.

2. **Dynamic Deck Scaling:**
   - **2–6 players:** 15 cards (3 copies per role).
   - **7–8 players:** 20 cards (4 copies per role).
   - **9–10 players:** 25 cards (5 copies per role).

3. **Room Settings:**
   - Single configurable setting: `responseTimeoutSec` only (`null | 15 | 20 | 30`, default `null` = `بدون مؤقت`).
   - Do NOT invent additional toggles or settings not explicitly specified.

4. **Security & Data Separation:**
   - Secret deck and players' unrevealed hands live strictly in locked `coup_private_state`.
   - Direct client `SELECT` on `coup_private_state` is **denied via RLS**; only `SECURITY DEFINER` RPCs read or mutate private state.
   - Public match state (turn, phase, coins, revealed/lost cards, pending action, log) lives in `coup_public_state`.

5. **Rules Invariants:**
   - **Assassin coin rule:** 3 coins are **refunded** if the attacker is caught bluffing on a challenge; 3 coins are **spent/lost** if the Contessa blocks the assassination.
   - **Mandatory Coup:** At **`10+` coins** at the start of a player's turn, Coup (`-7`) is mandatory.

6. **Copy & Typography Standards:**
   - Use **Western digits (`0–9`)** everywhere in Coup copy (never Eastern Arabic-Indic digits `٠–٩`).
   - Use **`كابتن`** (NOT `نقيب`).
   - Wrap player range **`2–10`** in `<span dir="ltr">2–10</span>` so RTL bidi ordering renders `2–10 لاعبين` correctly.

7. **Zero Regression Boundary:**
   - Do NOT modify any Spy (`الجاسوس`) gameplay files, routes, styles, or Supabase RPCs when working on Coup.
