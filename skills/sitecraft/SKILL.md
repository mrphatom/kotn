---
name: sitecraft
description: "How to drive the full 68-tool SiteCraft v4.2 local MCP server — combining full 34-tool Enrichr website reverse-engineering parity + 3 native persistent Playwright session tools + 20 local Better-Design-grade design-engineering tools + 7 persistent Reference Vault tools (paired with `sitecraft-vault`) + 4 secondary Figma pre-build iteration tools — 100% locally with zero API credits. Load BEFORE the first SiteCraft call to route to the narrowest tool, inspect real on-disk capture bundles, memorize every captured reference into ~/.sitecraft/vault/, verify dynamic WebGL/GSAP/Lenis interactions live with Playwright, optionally iterate designs in Figma before building, extract/create OKLCH design systems, and enforce deterministic spacing, WCAG contrast, comprehension, first-visit, and pixelmatch reviews before presenting UI."
---

# SiteCraft v4.2: Capture → Memorize → Iterate (Figma) → Design → Verify → Rebuild (68 Local MCP Tools)

SiteCraft renders pages in a real Chromium browser with WebGL2/SwiftShader, CDP CSS coverage, Three.js/R3F scene-graph traps, and live rAF/GSAP hooks — and pairs that with a full 20-tool local Design-Engineering suite. **Zero API credits, 100% local.**

An automated capture is an **X-ray, not proof of live runtime behavior**. A shader, uniform, CSS rule, or bundled GSAP call existing in a capture does NOT prove it fires for a real visitor. Follow the disciplined workflows below so you never fabricate effects, ship broken builds, or present unreviewed UI.

---

## 1. Pick the Right Workflow

### Workflow A — Reverse-Engineer, Clone, Mirror, or Lift an Effect from a Live URL (+ Auto-Memorize via `sitecraft-vault`)
1. **Capture narrowly first** (§2) — or run `sitecraft_rebuild_brief` when you need a complete local mirror (`REBUILD.md`, `styles/used.css`, `original/rendered.html`, `analysis/*.json`, `models/scene/scene.gltf`, `shaders/*.glsl`, `verify_rebuild.mjs`, `capture.zip`). Every capture **automatically** logs into `~/.sitecraft/vault/`; enrich with tags/vibe via `sitecraft_vault_save` (see the paired **`sitecraft-vault`** subskill).
2. **Read the on-disk bundle** — never rebuild from a truncated text summary. Open `<outDir>/REBUILD.md`, `analysis/design-tokens.json`, `analysis/bundle-forensics.json`, `analysis/scroll-motion.json`, `analysis/raf-timing.json`, `analysis/interaction-states.json`, and `styles/used.css`.
3. **Verify live behavior BEFORE coding** (§4) — confirm hover, cursor, click, scroll, and WebGL responses against the **live URL** using `sitecraft_interact_with_page` or a persistent `sitecraft_playwright_open` → `sitecraft_playwright_exec` → `sitecraft_playwright_close` session.
4. **Rebuild & prove fidelity (Strict Verbatim Rule):** Follow `REBUILD.md` order and reproduce mirrored/cloned sites **faithfully as they are** — never run `sitecraft-vault` Mode D taste preferences or Mode E unslop/redesign passes on a 1:1 clone/mirror. Verify with `node <outDir>/verify_rebuild.mjs <local_url>` (or `sitecraft_compare_screenshots`) AND `sitecraft_design_inspect_spacing` before presenting.

### Workflow B — Build or Redesign Any UI, Dashboard, or Landing Page (Vault + Local Better-Design + Premium Design Finale)
1. **Consult the Reference Vault (`sitecraft-vault`) by Native Category:** Route by the build's native vertical (`sitecraft_vault_manage({ action: "categories" })` → `sitecraft_vault_search({ category })` → `sitecraft_vault_compose({ brief, category })`), selectively applying any matching category-scoped `userTastePreferences` (Mode D). For an existing brand/URL, call `sitecraft_design_extract_oklch` (or `sitecraft_design_find_system` → `sitecraft_design_get_kit` / `sitecraft_design_create_system`).
2. **Principles, platform guides & Mode E Premium Design Finale:** Call `sitecraft_design_ui_principle`, `sitecraft_design_ux_principle`, `sitecraft_design_get_guide`, and run `sitecraft-vault`'s **Mode E Premium Design Finale** (`references/premium-design-finale.md` — synthesizing `charles-unslop`, `unslop`, `charles-unreasonable-craft`, `impeccable`, `emil-design-eng`, `gsap-core`, `lenis`, `shadcn`, `ui-ux-pro-max`).
3. **Build cleanly:** Use realistic domain sample data, verified icons (`sitecraft_design_icons` via Iconify, or custom SVGs checked with `sitecraft_design_review_svg`), `tabular-nums` on figures, and `:focus-visible` outlines.
4. **Audit & fix before presenting:** Run:
   - `sitecraft_design_review_rules` (checklist)
   - `sitecraft_design_check_comprehension` (5-test copy/JSX audit + team rules)
   - `sitecraft_design_inspect_spacing` (live Playwright geometry + touch targets + overlaps + line measure + Tailwind v4 OKLCH WCAG 2.2 AA contrast — accepts live `url` OR raw `html`!)
   - `sitecraft_design_check_first_visit` (5 personas: desktop scanner, mobile thumb, keyboard Tab + focus ring, reduced-motion, dark-scheme contrast)
   - Fix **every `critical` and `serious` finding**, then re-check once with `previous_findings`.

---

## 2. Narrow-First 68-Tool Intent Router

Not sure which tool to pick? Call `sitecraft_design_search_tools({ task: "..." })`.

| What you need | Exact Tool Name(s) |
|---|---|
| Plain text / markdown off a page | `sitecraft_scrape_url`, `sitecraft_batch_scrape` |
| Quick executive survey (stack, headers, robots, top tokens) | `sitecraft_extract_site_profile` |
| Rendered DOM, headings, landmarks, links, forms, SVGs | `sitecraft_reverse_engineer_dom`, `sitecraft_analyze_page_state` |
| Design tokens, `:root` vars, OKLCH/Tailwind v4 palette, fonts | `sitecraft_extract_design_system`, `sitecraft_design_extract_oklch` |
| CSS coverage, HTML SEO/a11y, JS bundle fingerprint | `sitecraft_analyze_css`, `sitecraft_analyze_html`, `sitecraft_analyze_javascript` |
| GSAP, ScrollTrigger, Lenis, bundle forensics, 60fps rAF | `sitecraft_reverse_engineer_animations` |
| WebGL2 contexts, active/custom GLSL shaders, uniforms | `sitecraft_reverse_engineer_webgl` (keep `include_shader_source: false` first!) |
| Live Three.js / R3F scene graph + glTF 2.0 export | `sitecraft_extract_scene_graph` (pass `max_meshes`) |
| Assets download / source-map recovery | `sitecraft_reverse_engineer_assets`, `sitecraft_extract_assets`, `sitecraft_extract_source_maps` |
| Live hover / click / fill / wheel verification + PNGs | `sitecraft_interact_with_page` |
| Stateful multi-step Playwright or CDP-attach (`cdp_url`) | `sitecraft_playwright_open`, `sitecraft_playwright_exec`, `sitecraft_playwright_close` |
| Screenshot (light/dark/scroll), pixelmatch diff, image palette | `sitecraft_take_screenshot`, `sitecraft_compare_screenshots`, `sitecraft_extract_color_palette` |
| Full site mirror (`REBUILD.md` + `capture.zip` + glTF) | `sitecraft_rebuild_brief`, `sitecraft_get_capture_result`, `sitecraft_reverse_engineer_full` |
| Multi-page discovery (nested sitemaps) & crawl | `sitecraft_map_site`, `sitecraft_crawl_site`, `sitecraft_cache_invalidate` |
| Structured data, contacts, socials, OCR, PDF, sheets, search | `sitecraft_extract_structured_data`, `sitecraft_extract_contacts`, `sitecraft_extract_socials`, `sitecraft_ocr_image`, `sitecraft_ocr_document`, `sitecraft_parse_pdf`, `sitecraft_analyze_spreadsheet`, `sitecraft_search_web`, `sitecraft_search_deep` |
| UI/UX principles, platform guides & review rules | `sitecraft_design_ui_principle`, `sitecraft_design_ux_principle`, `sitecraft_design_get_guide`, `sitecraft_design_review_rules` |
| Spacing/WCAG geometry, comprehension, dashboard, SVG, 5-persona | `sitecraft_design_inspect_spacing`, `sitecraft_design_check_comprehension`, `sitecraft_design_review_dashboard`, `sitecraft_design_review_svg`, `sitecraft_design_check_first_visit` |
| Design system catalog, custom project, kits, specimen, config | `sitecraft_design_find_system`, `sitecraft_design_create_system`, `sitecraft_design_get_kit`, `sitecraft_design_preview_system`, `sitecraft_design_config` |
| Icons (Iconify), team rules, feature map, slides/sales/social | `sitecraft_design_icons`, `sitecraft_design_team_rules`, `sitecraft_design_feature_map`, `sitecraft_design_make_asset`, `sitecraft_design_search_tools` |
| **Persistent Reference Vault (`sitecraft-vault`)** | `sitecraft_vault_save`, `sitecraft_vault_get`, `sitecraft_vault_search`, `sitecraft_vault_patterns`, `sitecraft_vault_compare`, `sitecraft_vault_compose`, `sitecraft_vault_manage` |
| **Secondary Figma Pre-Build Iteration (on-demand)** | `sitecraft_figma_inspect`, `sitecraft_figma_export_tokens`, `sitecraft_figma_iterate`, `sitecraft_figma_comment` |

Deep references bundled with this skill:
- **`references/capture-subsystems.md`** — exact output files, JSON fields, and subsystem traps.
- **`references/recreate-and-isolate.md`** — whole-site rebuild vs. single-element isolation playbook.
- **`references/design-engineering.md`** — complete guide to the 20 `sitecraft_design_*` tools, 12 catalog IDs, and pass criteria.
- **`references/interoperability-and-scouting.md`** — surfing directories (Awwwards/Godly/SiteInspire/Mobbin) to extract live URLs, multi-site scouting, and pairing with external MCPs/skills (`awwwards`, `shadcn`, `refero-design`, `gsap-core`, `lenis`, `react-bits`, etc.).

---

## 3. Known Traps & How to Avoid Them

1. **ES-Bundled GSAP / Lenis (`gsapCalls: []`):** Modern Vite/Next bundles do not expose `window.gsap`. Never conclude there is no GSAP — read `analysis/bundle-forensics.json` (extracted easings, durations, ScrollTrigger configs, plugins, post-processing passes), `analysis/raf-timing.json` (wheel-scroll 60fps curves), `analysis/scroll-motion.json`, and `motion-frames/*.png`.
2. **Blank WebGL Canvas with No JS Exception:** Check browser console via `sitecraft_playwright_exec({ action: "get_console" })` for `THREE.WebGLProgram: Shader Error`. GLSL reserves `sample`, `patch`, `flat`, `filter`, `input`, `output`, `centroid` — rename any variable colliding with them.
3. **Local SPA Capture 404s on Dynamic JS Chunks:** Serve captured bundles via `python3 /home/boxd/.agents/skills/sitecraft/scripts/serve_capture.py <capture_dir> 8811` (automatically repairs bare `./chunk.js` relative imports and sets `.glb`/`.hdr`/`.woff2`/`.glsl` MIME types).
4. **Hover State Looks Missing in Screenshot:** Synthetic mouse positions can reset before screenshot capture. Verify hover rules with `sitecraft_interact_with_page` (returns exact `styleDiffs` from `getComputedStyle`) or `sitecraft_playwright_exec` (`hover` + `evaluate`).
5. **Context Hygiene on Large Results:** Call `sitecraft_reverse_engineer_webgl` with `include_shader_source: false` (default), check which shaders have `usedInActiveProgram: true && isCustomShader: true`, and read ONLY those `.glsl` files from `<outDir>/shaders/`.

---

## 4. Mandatory Live Behavioral Verification

Before building any interactive or animated feature (cursor trail, hover morph, pinned scroll section, WebGL distortion, drawer/modal):
1. Call `sitecraft_interact_with_page` (actions: `hover`, `click`, `move_mouse`, `scroll`, `wheel`, `fill`, `press`, `select`, `wait`) OR `sitecraft_playwright_open` + `sitecraft_playwright_exec` (`inspect_webgl`, `sample_raf`, `set_viewport`, `emulate_media`, `screenshot`, `get_console`) against the **live URL**.
2. Inspect the returned PNGs and `styleDiffs` / `domMutations`. If visual evidence disagrees with what a static shader/CSS rule suggested, trust the live evidence.

---

## 5. Reuse vs. Reimplement Guardrails

| Captured Artifact | Reuse Verbatim? | Rule |
|---|---|---|
| Measured tokens (OKLCH/hex, type scale, spacing, breakpoints) | Yes | Factual measurements |
| Semantic layout skeleton & CSS grid structure | Yes | Structural layout |
| Open-license webfonts (Google Fonts / OFL) | Yes | Load cleanly with `font-display: swap` |
| Paid/proprietary font binaries (Typekit, Monotype, Hoefler) | **No** | Check `licensedHostWarnings`; swap for an open-license match |
| Long-form copy, brand prose, trademarks & logos | **No** | Author original copy & assets unless explicitly authorized |
| Custom GLSL shader source or complex animation code | **No** | Study active uniforms & visual output, then write clean original code |

---

## 6. Cross-Skill / Cross-MCP Pairing & Directory Surfing

- **Directory / Gallery Links (`awwwards.com`, `godly.website`, `siteinspire.com`, `mobbin.com`, etc.):** Never capture the aggregator's own page chrome. Use a connected provider MCP (e.g., `awwwards` `search_sites`/`get_site_details`) OR surf live with `sitecraft_playwright_open` → `sitecraft_playwright_exec` (search, filter, click showcase cards, follow the outbound **"Visit Site"** / live preview URL). Capture **1 or multiple (3–5)** live winners directly into `~/.sitecraft/vault/`, then compare (`sitecraft_vault_compare`) and synthesize a brand-new original build (`sitecraft_vault_compose`).
- **Working with Paired MCPs & Skills (`shadcn`, `awwwards`, `refero-design`, `gsap-core`, `lenis`, `liquid-glass`, `react-bits`, `better-design`):** Always read the paired skill's `SKILL.md` or MCP tool schemas first, let each provider handle its specialty (discovery, component registry, specialized motion), and pair it with SiteCraft's capture, Vault synthesis, and Playwright/WCAG review gates.
- **Secondary Figma Pre-Build Iteration (when asked):** Use `sitecraft_figma_iterate` (works offline, zero auth — generates 3 editable Figma-pasteable `1440×900` SVG artboards + a Playwright PNG side-by-side comparison board), `sitecraft_figma_export_tokens` (W3C DTCG / Tokens Studio JSON), `sitecraft_figma_inspect` (pulls live frames/tokens via `FIGMA_TOKEN` or boxd `run figma`), and `sitecraft_figma_comment` to iterate design directions before coding. See **`references/interoperability-and-scouting.md`**.
- **Native Graple Engine Pairing (`/graple`):** Graple (`/home/boxd/graple/`, skill `~/.agents/skills/graple/SKILL.md`) is an independent companion engine. On **Workflow A (1:1 clones/mirrors)**, set `node /home/boxd/graple/dist/cli.js mode clone` so Graple bypasses all anti-slop/taste checks, then restore `mode original` afterward. On **Workflow B (original builds/redesigns)**, pair SiteCraft's Vault and live auditors with `graple_blueprint` (design + scroll-coupling direction) and `graple_audit_code` (contrastive slop ledger + GSAP/Lenis motion assertions).

---

## 7. Bundled Helper Scripts

- `python3 /home/boxd/.agents/skills/sitecraft/scripts/serve_capture.py <capture_dir> [port]` — fixes dynamic JS chunk imports and serves a capture with full WebGL/3D/font MIME types.
- `python3 /home/boxd/.agents/skills/sitecraft/scripts/diff_screenshots.py <original.png> <rebuild.png> [diff_out.png]` — computes visual similarity %, pixel delta, quadrant breakdown, and outputs a visual diff heatmap PNG.
