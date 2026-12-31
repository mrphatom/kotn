# SiteCraft Cross-MCP / Cross-Skill Pairing & Gallery Scouting Playbook

SiteCraft (`sitecraft` + `sitecraft-vault`) is designed to **orchestrate and compound** with any other installed MCP server, skill, or live design gallery — never working in a silo.

---

## 1. Surfing Design Directories & Aggregators (Awwwards, Godly, SiteInspire, Land-book, Mobbin, Framer Gallery, etc.)

**Golden Rule:** When a user drops a link to an aggregator/gallery (e.g., `https://www.awwwards.com/sites/...`, `https://godly.website/...`, `https://www.siteinspire.com/...`), **NEVER capture the aggregator's own page chrome as the design reference.** Always follow through to the **actual live website URL(s)**!

### Path A — Provider Has a Connected MCP (Fastest, Zero Friction)
Check if an MCP matches the provider (e.g., `awwwards`, `motionsites-studio`, `getdesign`, `design-inspiration`, `miromiro`, `shadcn`, `better-design`):
1. Read the provider MCP's tool schemas (`<appDataDir>/mcp/<serverName>/<tool>.json`) or paired skill (`SKILL.md`).
2. Example with **`awwwards` MCP**:
   - Call `search_sites` / `shortlist_references` / `new_winners` / `get_site_details` to discover 3–5 award-winning sites matching the brief and pull their real live URLs.
   - Hand each live URL to SiteCraft (`sitecraft_vault_save` or `sitecraft_rebuild_brief`) so every scouted winner is captured and permanently memorized into `~/.sitecraft/vault/`.
   - Run `sitecraft_vault_compare` + `sitecraft_vault_patterns` + `sitecraft_vault_compose` to synthesize a **brand-new original build** combining the strongest hero, typography, GSAP/Lenis motion, and WebGL patterns across all scouted winners.

### Path B — Direct Live Surfing via `sitecraft_playwright_*` (Works on ANY Gallery Site)
When no dedicated MCP exists (or the user drops a direct gallery/search URL):
1. Open the gallery with `sitecraft_playwright_open({ url })`.
2. Use `sitecraft_playwright_exec` to **surf like a human**:
   - Search / click category filters (`fill`, `press`, `click`, `wheel`)
   - Open one or **multiple** showcase detail cards
   - Extract the outbound **"Visit Site" / live preview URL(s)** via `evaluate` (e.g., reading external `a[target="_blank"]` or `a[href*="http"]` links that leave the gallery domain) — **do NOT blindly click `target="_blank"` buttons**, which open unmanaged popup tabs; extract the `href` and pass it directly to `sitecraft_vault_save` or `goto`.
3. Close the gallery session (`sitecraft_playwright_close`) once you have the target live URL(s).
4. Capture **1 reference** (for cloning/lifting) OR **3–5 references** (for multi-site Vault synthesis) using `sitecraft_vault_save` / `sitecraft_rebuild_brief` — every captured live site automatically logs into `~/.sitecraft/vault/` with permanent desktop + mobile thumbnails.

---

## 2. Pairing SiteCraft with Implementation & Component Skills / MCPs

Whenever the user asks to pair SiteCraft with another skill or MCP, read its `SKILL.md` / tool schemas first and split responsibilities cleanly:

| Paired MCP / Skill | What It Owns | What SiteCraft + Vault Owns |
|---|---|---|
| **`awwwards` / `awwwards-mcp`** | Curated award discovery, categories, nominees, shortlist URLs | Deep live capture (glTF, active GLSL, bundle forensics, rAF timing), permanent `~/.sitecraft/vault/` memory, multi-site synthesis, Playwright & WCAG audits |
| **`shadcn` MCP / skill** | Registry search (`list_items_in_registries`, `view_items_in_registries`), CLI install (`get_add_command_for_items`), accessible primitives | Extracted OKLCH / Vault `@theme` tokens mapped onto shadcn CSS vars, motion/WebGL choreography, live spacing/WCAG/comprehension audits |
| **`refero-design` / `redesign-screen` / Mobbin** | Real-app UX screen/flow benchmarks & pattern selection | Live Playwright DOM/spacing geometry (`sitecraft_design_inspect_spacing`), 5-persona first-visit walks, comprehension & pixelmatch visual diffs |
| **`gsap-core` / `lenis` / `animate` / `liquid-glass` / `react-bits`** | Specialized motion idioms, Lenis frame-loop sync, WebGL glass/interactive primitives | Measured real-world GSAP/Lenis configs from Vault (`sitecraft_vault_patterns({ category: "gsap-motion" })`), live 60fps rAF verification (`sample_raf`) |
| **`better-design` MCP** | Cloud design-system studio / dashboard preview receipt (when explicitly required) | Local zero-credit pre-flight audits (`inspect_spacing`, `check_comprehension`, `review_svg`, `check_first_visit`), OKLCH extraction & Vault memory |

---

## 3. Multi-Reference Scout → Synthesize → Ship Workflow

When asked to *"scout Awwwards/Godly/etc. and build something new from the best references"*:
1. **Scout 3–5 live URLs** via the provider MCP or `sitecraft_playwright_*` surfing.
2. **Capture & Memorize all 3–5** via `sitecraft_vault_save({ url, category, rating, tags, vibe })` (auto-stores tokens, typography, gradients, layout, GSAP/Lenis, WebGL, and desktop/mobile thumbnails in `~/.sitecraft/vault/`).
3. **Compare & Pick Best-in-Class Layers:** Run `sitecraft_vault_compare({ slugs })` and `sitecraft_vault_patterns({ category })`.
4. **Synthesize Blueprint:** Run `sitecraft_vault_compose({ brief, pick: { tokens_from, hero_from, motion_from, webgl_from } })` to get a single cohesive Tailwind v4 `@theme` + architectural blueprint.
5. **Build with Paired Stack Tools:** Install components/icons via `shadcn` / `sitecraft_design_icons` / `gsap-core` / `lenis`, writing 100% original copy, brand identity, and shaders.
6. **Verify & Ship:** Run `sitecraft_design_inspect_spacing` + `sitecraft_design_check_comprehension` + `sitecraft_design_check_first_visit` and fix every `critical` and `serious` finding.

---

## 4. Secondary Figma Integration (Pre-Build Design Iteration, On-Demand)

Use SiteCraft's 4 `sitecraft_figma_*` tools **whenever the user asks to iterate designs in Figma before writing app code** (or shares a `figma.com/design/...` link):

1. **Iterate Visual Directions Before Coding (Works Offline, Zero Auth):**
   - Call `sitecraft_figma_iterate({ brand, headline, subhead, cta, vault_slugs })` to generate **3 editable Figma-pasteable `1440×900` SVG artboards** (clean grouped `Background`, `Header`, `Hero`, `ProofCards` layers) + a rendered Playwright **side-by-side PNG comparison board**.
   - Show the user the comparison board (or let them drag/paste any `.svg` artboard into Figma to tweak), lock the winning direction, then build!
2. **Export Vault / Design System Tokens to Figma Variables:**
   - Call `sitecraft_figma_export_tokens({ vault_slug })` or `sitecraft_figma_export_tokens({ design_system_id })` to emit a **W3C DTCG / Tokens Studio JSON** file + WCAG contrast audit + Google Fonts URL.
3. **Pull from Live Figma Files & Leave Review Comments:**
   - Call `sitecraft_figma_inspect({ url_or_key, node_id })` and `sitecraft_figma_comment({ action: "list" | "post", url_or_key, message })`.
   - Uses `FIGMA_TOKEN` (REST API) when set, or falls back automatically to boxd's `run figma` integration (returning the exact `run auth figma` link if not yet connected — never crashing).
