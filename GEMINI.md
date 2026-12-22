# Suhba (صحبة) — Strict 1:1 Figma-to-Code Rules

1. **Source of Truth (Zero Freelancing):**
   - Figma File Key: `Rgaq6M3saPuhIeXfzPtFg9`
   - Every screen MUST be inspected via the Figma MCP (`get_design_context`, `get_metadata`, `get_screenshot`, `get_variable_defs`) BEFORE writing a single line of code.
   - NEVER simplify, redesign, or replace visual details with your own "cleaner" or "basic" interpretation. Match spacing, radii, shadows, blurs, gradients, glows, opacity, and typography **1:1**.
   - **Never Invent or Split Unrequested UI:** Do NOT invent, split, or add any UI controls, toggles, badges, or copy that aren't explicitly in the Figma frame or the prompt. If something seems missing or helpful to split, ask the user first instead of freelancing it.

2. **Mandatory CSS Workarounds (NEVER skip gradients, bevels, or glows):**
   - **Gradient Strokes / Rim Borders:** Never replace a Figma gradient stroke with a flat `border`. Use the dual-background mask technique (`background: linear-gradient(...) padding-box, linear-gradient(...) border-box; border: 1px solid transparent;`), a `::before` pseudo-element with `mask-composite: exclude` (`-webkit-mask-composite: xor`), or an inline SVG border overlay.
   - **Global Directional Rim Rule:** NEVER apply a flat uniform `border: 1px solid rgba(255,255,255,...)` to any raised button, icon button, card, pill, or modal on `#000000` — even if a Figma layer's raw stroke property reports `SOLID`. Always use one of our shared `::before` `mask-composite: exclude` utility classes (`.rim-button`, `.rim-card`, `.rim-emerald`, `.rim-subtle`) so every element has a consistent skeuomorphic top-light-to-bottom-fade rim.
   - **Gradient Text:** Use `background: linear-gradient(...); -webkit-background-clip: text; background-clip: text; color: transparent;`.
   - **Skeuomorphic / Tactile Buttons:** Implement exact layered `box-shadow` stacks (1px inner top specular highlight + 3–4px darker bottom bevel lip + soft ambient outer glow) and vertical `linear-gradient` fills.
   - **Ambient Mist / Radial Glows:** Use positioned radial-gradient layers (`pointer-events-none`) or `filter: blur(...)` layers fading cleanly into `#000000`.
   - **Backdrop Blur / Glass:** Use both `backdrop-filter` and `-webkit-backdrop-filter`.

3. **Complex Icons, Vectors & Illustrations (NEVER swap for generic icons):**
   - If a vector, custom icon, or badge is too detailed for basic CSS or does NOT exist identically in `lucide-react`, **export it directly from Figma** via MCP / asset export as **SVG** (for icons/vectors) or **2x/3x WebP/PNG** (for character art like the Spy Game illustration) into `src/assets/` and render it directly.
   - NEVER invent a substitute icon from your own mind.

4. **Strict Responsive Scaling (Mobile & Tablet):**
   - Design baseline is **`390×844`** (`lang="ar" dir="rtl"`, `Alexandria`).
   - Mobile (`< 640px`): Full-bleed edge-to-edge native app feel (`min-h-[100dvh]`), respecting `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
   - Tablet / Desktop (`>= 640px`): Keep the authentic mobile app container centered gracefully (e.g., `max-w-[430px]`–`max-w-[480px]` on mobile/compact views, or clean expanded fluid layouts up to `max-w-[680px]` for multi-column grids like Games/Friends where appropriate) on a pure `#000000` background—never stretch buttons awkwardly across a wide monitor.

5. **Pacing & Self-Verification Loop:**
   - **Maximum 1 screen (or 1 shared component) per task.** Never build multiple screens in one turn.
   - After implementing a screen:
     1. Run `npm run build` and fix all TypeScript/CSS errors.
     2. Open the screen in `/browser` at **both `390×844` (Mobile) and `768×1024` (Tablet)**.
     3. Compare the rendered screenshot directly against the Figma screenshot (`get_screenshot`) side by side.
     4. Report any visual differences honestly and fix them BEFORE declaring done.
     5. Before reporting done, grep the modified CSS/TSX files for solid `border:` rules and confirm every rim border matching a Figma gradient stroke uses `mask-composite: exclude` or dual-background `border-box`.

6. **Core Locked Constraints:**
   - Pure black `#000000` background ONLY (zero blue or navy tint).
   - Emerald green accent only (muted coral/red for destructive/Spy warning states).
   - Left-pointing RTL forward chevrons (`‹`, NOT `>`) and outward arrows for exit/leave/logout.

7. **Project Isolation:**
   - This repo (`Suhbav1`) is a **100% standalone, greenfield project** — NOT linked to, sharing code with, or inheriting anything from any previous "Suhba / صحبة" folder, server, or database.
   - Never kill, reuse, or reference port `5173` or any external Suhba directory. Always use a dedicated port (`5199` in `vite.config.ts`).
   - Prefix all future `localStorage`/session keys, PWA cache names, and service worker scopes cleanly (`suhbav1_`).
