# SiteCraft v4.2 Design-Engineering Reference (20 Local Better-Design-Parity Tools)

Zero-credit local workflow for building, redesigning, auditing, and shipping high-craft UI, dashboards, landing pages, custom icons, and studio deliverables.

---

## 1. Mandatory 4-Step UI Build & Redesign Order

Never present a UI screen that skipped Step 2 or Step 4:

1. **Design System (`extract_oklch` / `find_system` → `get_kit` / `create_system`):**
   - Existing product/brand: call `sitecraft_design_extract_oklch({ url })` or `sitecraft_design_extract_oklch({ css })`.
   - If `isFlatBrand: true` or greenfield: call `sitecraft_design_find_system({ query, brief })`, then `sitecraft_design_get_kit({ id, target: "react" | "tailwind-v4" | "html" | "css" })` (or `sitecraft_design_create_system` with `url`, `brand_css`, `accent_hex`, `corners`).
   - Optionally inspect visual swatches first with `sitecraft_design_preview_system({ id })` and tweak tokens via `sitecraft_design_config`.
2. **Principles & Platform Guides:**
   - Before styling: `sitecraft_design_ui_principle({ topic })` — topics: `hierarchy`, `typography`, `color`, `dark-mode`, `spacing`, `cards-and-tables`, `forms-and-inputs`, `icon-drawing`, `motion`, `dashboards`, `marketing`.
   - Before flows/copy: `sitecraft_design_ux_principle({ topic })` — topics: `clarity`, `forms`, `flows`, `navigation`, `onboarding`, `empty-and-error-states`, `pricing-and-conversion`, `mobile`.
   - Domain-specific work: `sitecraft_design_get_guide({ guide })` — guides: `three-js`, `react-native`, `swiftui`, `dashboard`, `landing-page`, `shopify`, `widget`, `sales`, `remotion-video`.
3. **Build:**
   - Keep copy concise, plain, and outcome-driven; use realistic domain data (zero "Lorem ipsum" / "TBD").
   - Fetch clean icons via `sitecraft_design_icons` (`detect` → `find_library` → `find_icons` → `install` in `react` TSX or `svg`).
   - Audit custom drawn SVGs/icon sets with `sitecraft_design_review_svg` (supports single `svg` OR batch `icons: [{ name, svg }]`, checks viewBox, stroke consistency, ARIA, Chromium `getBBox()` optical fill & centering, and renders 16/24/48px light & dark PNG sheets).
4. **Review & Fix Gate:**
   - Load rules: `sitecraft_design_review_rules({ category: "all" })`.
   - Audit copy/JSX: `sitecraft_design_check_comprehension` (5 tests: Mom test + team rules, 15-second test, Screenshot test, Focus test, Block test, plus Phone & Slide surface checks). Re-check with `previous_findings` after fixing `critical`/`serious` issues.
   - Audit dashboards: `sitecraft_design_review_dashboard({ screen, source })` (app shell, app-scale title, `tabular-nums`, `<thead>/<th>` + `overflow-x-auto`, Loading/Empty/Error states, icon-button `aria-label`).
   - Audit rendered geometry & WCAG 2.2 AA contrast: `sitecraft_design_inspect_spacing({ url })` OR `sitecraft_design_inspect_spacing({ html })` — resolves CSS Color 4 (`oklab()`, `oklch()`, `color(display-p3 ...)`) accurately via Chromium canvas!
   - Walk 5 first-time personas: `sitecraft_design_check_first_visit({ url })` — verifies desktop above-the-fold H1/CTA/console, mobile 390px overflow/font-size, keyboard Tab + visible `:focus-visible` ring, `prefers-reduced-motion`, and `prefers-color-scheme: dark` body contrast.

---

## 2. All 12 Curated WCAG-AA Design Systems (`sitecraft_design_find_system`)

| Catalog ID | Mode | Aesthetic / Best Fit |
|---|---|---|
| `kinetic-obsidian-lime` | Dual | Creative studios, WebGL showcases, developer tools, kinetic agencies |
| `warm-craft-forest` | Light | Local services, trades, founder-led B2B growth studios, conversion sites |
| `clinical-alabaster` | Light | Precision SaaS dashboards, analytics, developer platforms, B2B |
| `editorial-swiss-paper` | Light | Architecture, design studios, magazines, hardware portfolios |
| `terminal-phosphor` | Dark | AI infrastructure, cybersecurity, CLI products, observability dashboards |
| `luxury-warm-ivory` | Light | Real estate, hospitality, luxury retail, boutique ecommerce |
| `consumer-coral-pop` | Light | Consumer mobile apps, retail fintech, delivery, community apps |
| `studio-midnight-amber` | Dark | Audio hardware, 3D software, pro media tools, gaming dashboards |
| `editorial-ink-cream` | Light | Long-form publishing, research newsletters, legal/advisory studios |
| `fintech-slate-indigo` | Dark | Banking, treasury, payments, trading terminals, CFO workspaces |
| `healthcare-sage-clean` | Light | Healthcare, telehealth, wellness, biotech, patient booking portals |
| `brutalist-mono-volt` | Light | Experimental tools, events, streetwear ecommerce, sharp launches |

---

## 3. Team Rules, Feature Maps & Studio Assets
- **Persistent Team Rules (`sitecraft_design_team_rules`):** Stored at `~/.gemini/config/sitecraft-team-rules.md`. Include `Banned words: ...` or `Approved words: ...` and `sitecraft_design_check_comprehension` automatically enforces them on every screen!
- **Feature Map (`sitecraft_design_feature_map`):** Maintains `.sitecraft/feature-map.json` linking product features → user flows → source files.
- **Studio Assets (`sitecraft_design_make_asset`):** Renders token-true `slides`, `sales-page`, or `social-image` to HTML + Playwright PNG + PDF using any catalog or custom `design_system_id`. Always visually inspect the output PNG and run `sitecraft_design_check_comprehension` on slide/sales copy before sharing!
