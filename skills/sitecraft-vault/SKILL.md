---
name: sitecraft-vault
description: "Persistent category-indexed structural reference memory, cross-site pattern library, self-improving user taste memory, and High-Budget Premium Design Finale subskill paired with SiteCraft MCP (7 Vault tools) and the main `sitecraft` skill. Activate in TWO situations: (1) ALWAYS when the user provides a URL to clone, mirror, scrape, inspect, or reference — automatically memorize and categorize into 15 native verticals in ~/.sitecraft/vault/ (for 1:1 clones/mirrors, reproduce faithfully verbatim with ZERO Mode D/E interference); and (2) whenever the user asks to design, build, or redesign a website/app — route by native category, selectively apply category-scoped user taste preferences (Mode D), synthesize a multi-site blueprint, and run the Mode E Premium Design Finale (charles-unslop, unslop, charles-unreasonable-craft, impeccable, gsap, lenis, shadcn, ui-ux-pro-max)."
---

# SiteCraft Vault: Memorize Every Reference → Mine Patterns → Compose Zero-Slop Builds

`sitecraft-vault` turns every website you clone, scrape, or inspect with SiteCraft into permanent **structural design & engineering memory** stored in `~/.sitecraft/vault/` (JSON dossiers + permanent desktop/mobile PNG thumbnails that survive `/tmp` cleanup).

---

## 1. Mode A — Memorize, Tag & Curate (Whenever User Gives a URL)

Whenever the user provides a URL to **clone, mirror, scrape, audit, or reference**:

1. **Auto-Logging on Every Capture:** Any `sitecraft_rebuild_brief`, `sitecraft_reverse_engineer_full`, `sitecraft_extract_site_profile`, `sitecraft_extract_design_system`, `sitecraft_reverse_engineer_animations`, `sitecraft_reverse_engineer_webgl`, `sitecraft_extract_scene_graph`, or `sitecraft_reverse_engineer_dom` call on a public URL **automatically** logs and additively merges into `~/.sitecraft/vault/entries/<slug>.json` + `index.json` + copies `thumbs/<slug>-desktop.png` & `<slug>-mobile.png` (`localhost`/`127.0.0.1` dev servers are automatically skipped so local build verification never pollutes the Vault).
2. **Enrich & Categorize Without Re-Capturing:** After studying the site, call `sitecraft_vault_save({ slug, category, subcategories, rating, favorite, tags, vibe, notes })` (or `sitecraft_vault_manage({ action: "update", ... })`) to file it into its **native website category** so future builds pull domain-accurate references:
   - **15 Canonical Native Categories (`category` + optional `subcategories[]`):**
     - `web3` (Solana, Crypto, DeFi, Protocols) · `ai` (LLMs, Agents, Frontier Tech) · `saas` (B2B Apps, Productivity, Dashboards) · `devtools` (CLIs, APIs, SDKs, Infra) · `fintech` (Banking, Payments, Trading)
     - `studio` (Creative Studios, Agencies, WebGL Labs) · `portfolio` (Personal Showcases, Designers, Engineers) · `ecommerce` (DTC Stores, Retail, Consumer Brands) · `food` (Restaurants, Cafes, Culinary & CPG) · `hospitality` (Hotels, Resorts, Travel, Booking)
     - `climate` (Eco Funds, Solar, Sustainability, Energy) · `healthcare` (Clinics, Biotech, Wellness) · `editorial` (Magazines, Publications, Culture) · `gaming` (Interactive 3D Worlds, Esports) · `real-estate` (Architecture, Property, Interiors)
   - **`rating`:** `1–5` (`5` = Awwwards-tier craft; `favorite: true` boosts ranking in search & compose)
   - **`tags`:** standard taxonomy (see `references/vault-schema-and-mixing.md`)
   - **`notes`:** concrete engineering/UX takeaways (e.g., `"Sticky 3-column bento with 1px hairline borders"`, `"ScrollTrigger scrub: 1.2 rotating WebGL emblem"`)
3. **Prune Noise:** Delete broken/test captures via `sitecraft_vault_manage({ action: "delete", slug })` so the Vault stays high-signal as it scales to hundreds of sites.

---

## 2. Mode B — Compose & Build Without a URL (Anti-Slop Greenfield Workflow)

Whenever the user asks to **design or build a website, landing page, or app** and provides **NO reference URL**:

1. **Route by Native Category First (Never Grab Off-Domain References):**
   - Inspect live category coverage with `sitecraft_vault_manage({ action: "categories" })` (returns all 15 native verticals with primary/secondary counts, slugs, and empty gaps).
   - Search natively for the user's vertical: `sitecraft_vault_search({ category, query, mode, min_rating })` (aliases like `hotel` → `hospitality`, `restaurant` → `food`, `solana`/`crypto` → `web3`, `agency` → `studio` normalize automatically and match both primary `category` and `subcategories`).
   - **Native-Coverage Fallback:** If the target category has `0` native entries, either scout 2–3 native references via Mode C (Awwwards / Godly / Mobbin) OR pair cross-category Vault motion/layout primitives with SiteCraft's 12 WCAG-AA catalog systems (`sitecraft_design_find_system` → `sitecraft_design_get_kit`) while adhering to the vertical's `nativeDesignCue`.
2. **Mine Category-Scoped Patterns & Compare:**
   - Need a specific ingredient from the same vertical? Call `sitecraft_vault_patterns({ category, site_category })` across:
     `heroes` | `typography` | `colors` | `gradients` | `spacing` | `gsap-motion` | `webgl-shaders` | `micro-interactions` | `stacks`
   - Deciding between 2–5 references? Call `sitecraft_vault_compare({ slugs: [...] })` for a side-by-side matrix of palette contrast, H1/body scale, section cadence, Lenis/GSAP plugins, and WebGL shader counts.
3. **Synthesize a Native-First Multi-Site Blueprint (or Iterate in Figma First):**
   - Call `sitecraft_vault_compose({ brief, category, mode, pick: { tokens_from, hero_from, motion_from, webgl_from } })`. Even if `category` is omitted, the engine auto-infers `targetCategory` from `brief`, prioritizes native-category matches first, and reports `nativeCategoryMatchCount`, `nativeDesignCue`, and `categoryAdvice`.
   - **Optional Pre-Build Figma Iteration:** If the user wants to review/iterate visual directions before coding, pass the selected `vault_slugs` to `sitecraft_figma_iterate` (generates 3 editable Figma-pasteable SVG artboards + a side-by-side PNG board) and `sitecraft_figma_export_tokens` (W3C DTCG / Tokens Studio JSON).
   - It outputs:
     - Ready-to-drop **`starterThemeCss`** (Tailwind v4 `@theme` OKLCH variables) + **`googleFontsUrl`** + **`contrastAudit`**
     - Concrete **`layoutAndHero`** cadence, **`motionAndMicroInteractions`** (Lenis + GSAP easings/durations/ScrollTriggers + hover diffs), and **`webglAndShaders`** architecture.
   - Follow the **5 Pattern-Mixing Cohesion Rules** in **`references/vault-schema-and-mixing.md`** so borrowed patterns never clash.
4. **Run the High-Budget Premium Design Finale & Verification Gate (Mode E):**
   - Load `references/premium-design-finale.md` and pull targeted craft rules from the verified active + archived design skills (`charles-unslop`, `unslop`, `charles-unreasonable-craft`, `impeccable`, `emil-design-eng`, `gsap-core`, `gsap-performance`, `lenis`, `shadcn`, `ui-ux-pro-max`).
   - Load `sitecraft_design_ui_principle`, `sitecraft_design_ux_principle`, and `sitecraft_design_get_guide`.
   - Author 100% original copy, brand identity, and clean original GLSL shaders (swap any paid font flagged in `licensedWarnings`).
   - Run `sitecraft_design_inspect_spacing` + `sitecraft_design_check_comprehension` + `sitecraft_design_check_first_visit`, visually inspect rendered desktop + mobile + interactive screenshots, and fix every `critical` and `serious` finding before presenting.

---

## 3. Mode C — Scout Multiple References from Directories & Paired MCPs (Awwwards, Godly, Mobbin, Shadcn, etc.)

Whenever the user drops a **gallery/directory link** (e.g., `awwwards.com`, `godly.website`, `siteinspire.com`, `mobbin.com`) OR asks to **pair with another MCP/skill** (`awwwards`, `shadcn`, `motionsites-studio`, `design-inspiration`, `refero-design`, `gsap-core`, `lenis`, `react-bits`):

1. **Read the Paired MCP / Skill First:** Inspect the paired MCP's tool schemas or `SKILL.md` so you invoke its exact tools cleanly alongside SiteCraft.
2. **Follow Through to Live URLs (Never Memorize Aggregator Chrome):**
   - If a provider MCP is connected (e.g. `awwwards` `search_sites` / `shortlist_references` / `get_site_details`), pull 3–5 live winner URLs directly.
   - Otherwise surf the gallery live using `sitecraft_playwright_open` + `sitecraft_playwright_exec` (search, click filters, open showcase cards, extract outbound **"Visit Site" / live preview URLs**).
3. **Batch-Memorize & Synthesize Original Work:**
   - Capture each live URL with `sitecraft_vault_save` (permanently logging tokens, typography, gradients, motion, WebGL, and desktop/mobile thumbnails into `~/.sitecraft/vault/`).
   - Compare (`sitecraft_vault_compare`) → mine best layers (`sitecraft_vault_patterns`) → synthesize a brand-new original blueprint (`sitecraft_vault_compose`).
   - Build using any paired implementation skill/MCP (`shadcn`, `gsap-core`, `lenis`, `liquid-glass`) and close with SiteCraft's `sitecraft_design_*` verification gates. See `/home/boxd/.agents/skills/sitecraft/references/interoperability-and-scouting.md`.

---

## 4. Mode D — Self-Improvement Loop (Capture & Selectively Apply User Taste Preferences)

> **STRICT CLONE / MIRROR ISOLATION:** Never apply Mode D learned preferences to 1:1 **cloned or mirrored** sites — mirrored/cloned sites must always be reproduced **as they are**. Mode D applies **only** to original builds, redesigns, and greenfield synthesis (Modes B & C).

Every build and refinement round teaches SiteCraft what the user loves (and dislikes). Persist those taste signals into `~/.sitecraft/vault/preferences.json` so future builds in the **same native category** start closer to the user's real taste — without ever spamming them blindly:

1. **Capture on Every Meaningful Taste Refinement:**
   - Whenever the user gives concrete visual, layout, button, navbar, motion, or footer feedback (e.g., *"turn the secondary hero button into a smaller dashed-underline link right beneath the main pill button"*, *"use true `#000000` black on dark WebGL heroes"*, *"merge the rounded-top footer flush with the bottom of the screen"*), call:
     ```
     sitecraft_vault_manage({
       action: "learn_preference",
       preference_id: "hero-secondary-cta-dashed-link",
       rule: "...",
       categories: ["web3", "ai", "devtools", "saas"],
       area: "buttons",
       when_to_apply: "Centered hero with one dominant primary CTA and an optional secondary anchor.",
       avoid_when: "Split heroes or e-commerce/booking pages needing two equal-weight actions.",
       source_example: "Anchr hero: Try anchr deploy [↗] with dashed-underlined Explore Protocol beneath."
     })
     ```
2. **Strict Category Scoping (Zero Cross-Vertical Pollution):**
   - Always bind each preference to the **exact native `categories[]`** where it belongs (`web3`, `devtools`, `hospitality`, `food`, etc.). Only use `["global"]` for truly universal craft rules.
   - A `web3`/`devtools` CLI or hero-button preference will NEVER leak into a `hospitality` or `food` build because `sitecraft_vault_compose` and `list_preferences` filter strictly by the build's native category.
3. **Selective Application (Anti-Spam Rule):**
   - When `sitecraft_vault_compose` returns `userTastePreferences.items`, treat them as **selective craft guidance**, NOT a mandatory checklist to stamp onto every page.
   - Apply a preference ONLY when its `whenToApply` condition naturally matches the current section and its `avoidWhen` guard does not trigger. If the user later changes taste, prune or update it via `delete_preference` / `learn_preference`.

---

## 5. Mode E — High-Budget Premium Design Finale (Cross-Skill Anti-Slop & Craft Gate)

> **STRICT CLONE / MIRROR ISOLATION:** Mode E applies **ONLY** to original greenfield builds, redesigns, and multi-reference synthesis (Modes B & C). **NEVER** run Mode E (`charles-unslop`, `unslop`, `impeccable`, direction rewrites, or subtraction passes) on **mirrored or cloned websites** — when the user asks to clone, mirror, or replicate a URL, reproduce it **faithfully as it is** with zero unsolicited restyling or subtraction.

Before finalizing ANY original or redesigned website generated with `sitecraft-vault`, run the **6-Stage Premium Design Finale** in **`references/premium-design-finale.md`**, drawing directly from verified local active + archived design skills:

- **Anti-Slop & Direction:** `charles-unslop` (archive), `unslop`, `antialgorithm`, `design-taste-frontend` — write a 5-line product direction (banning hollow words like *clean/modern/sleek/minimal/premium*), **subtract before styling**, keep chrome quiet, and focus richness on 1–2 signature moments.
- **Award-Level Craft:** `charles-unreasonable-craft` (archive), `impeccable` (archive), `charles-polish` (archive), `emil-design-eng` — 4px grid, concentric radii (`inner = outer - padding`), one depth cue per surface, real domain copy, zero AI tells (no unchosen purple gradients, gradient text, glowing blobs, or emoji icons).
- **60fps Motion & Components:** `gsap-core`, `gsap-performance`, `lenis`, `charles-ux-animation` (archive), `shadcn`, `ui-ux-pro-max` — single Lenis+GSAP ticker driver (`autoRaf: false`, `lagSmoothing(0)`, `lenis.css`), composite-only transforms/opacity, `IntersectionObserver`-gated WebGL, accessible primitives, and `prefers-reduced-motion` parity.
- **Visual & Automated Proof:** Render and visually inspect desktop (`1440×900`), mobile (`390×844`), and interactive states alongside SiteCraft's `inspect_spacing`, `check_comprehension`, and `check_first_visit` gates — zero critical/serious findings, zero console errors, zero horizontal overflow.

---

## 6. All 7 Vault MCP Tools & CLI Reference

| Action | MCP Tool | CLI / Script |
|---|---|---|
| Capture URL / ingest dir / enrich slug | `sitecraft_vault_save` | `sitecraft vault ingest <capture_dir>` |
| Inspect full dossier + thumbnails | `sitecraft_vault_get` | `sitecraft vault show <slug>` |
| Multi-facet search (tags/stack/rating) | `sitecraft_vault_search` | `sitecraft vault search <query>` / `list` |
| Mine cross-site pattern library | `sitecraft_vault_patterns` | `sitecraft vault patterns <category>` |
| Side-by-side compare 2–5 sites | `sitecraft_vault_compare` | `sitecraft vault compare <s1> <s2>` |
| Synthesize blueprint + Tailwind v4 CSS | `sitecraft_vault_compose` | `sitecraft vault compose "<brief>"` |
| Stats, categories, re-tag, rate, preferences | `sitecraft_vault_manage` | `sitecraft vault stats` / `categories` / `prefs [cat]` / `delete <slug>` |
| Fast terminal inspector | — | `python3 /home/boxd/.agents/skills/sitecraft-vault/scripts/vault_inspect.py --stats` (or `--preferences --category <cat>`) |
