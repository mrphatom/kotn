# High-Budget Premium Design Finale (Cross-Skill Craft Synthesis)

> **STRICT SCOPE GUARD — DO NOT INTERFERE WITH CLONES / MIRRORS:**
> This playbook applies **exclusively** to original website builds, redesigns, and multi-reference synthesis (Modes B & C). When the user asks to **clone, mirror, or replicate** a live URL, **SKIP this entire playbook** and reproduce the target site **verbatim as it is** (exact layout, copy, colors, typography, assets, and motion without unslopping, subtracting, or restyling).

Whenever `sitecraft-vault` is generating a new website or redesigning one, pull specialized craft rules from the verified installed **active + archived** design skills below so every original build looks genuinely award-worthy and 100% unslopped.

---

## 1. Verified Local Skill Registry (Active + Archive)

Read the narrowest matching `SKILL.md` on disk whenever a build needs deep craft in that layer:

| Craft Layer | Active Skills | Archived Skills (`skills-archive`) |
|---|---|---|
| **Anti-Slop & Taste** | `/home/boxd/.agents/skills/unslop/SKILL.md`<br>`/home/boxd/.agents/skills/antialgorithm/SKILL.md`<br>`/home/boxd/.agents/skills/design-taste-frontend/SKILL.md` | `/home/boxd/.agents/skills-archive/charles-unslop/SKILL.md`<br>`/home/boxd/.agents/skills-archive/unslop-anything/SKILL.md`<br>`/home/boxd/.agents/skills-archive/learn-taste/SKILL.md` |
| **Award Craft & Polish** | `/home/boxd/.agents/skills/emil-design-eng/SKILL.md`<br>`/home/boxd/.agents/skills/baseline-ui/SKILL.md` | `/home/boxd/.agents/skills-archive/charles-unreasonable-craft/SKILL.md`<br>`/home/boxd/.agents/skills-archive/impeccable/SKILL.md`<br>`/home/boxd/.agents/skills-archive/charles-polish/SKILL.md`<br>`/home/boxd/.agents/skills-archive/craft/SKILL.md`<br>`/home/boxd/.agents/skills-archive/apple-design/SKILL.md`<br>`/home/boxd/.agents/skills-archive/charles-design-laws/SKILL.md` |
| **Motion & Smooth Scroll** | `/home/boxd/.gemini/skills/gsap-core/SKILL.md`<br>`/home/boxd/.gemini/skills/gsap-performance/SKILL.md`<br>`/home/boxd/.gemini/skills/lenis/SKILL.md` | `/home/boxd/.agents/skills-archive/charles-ux-animation/SKILL.md`<br>`/home/boxd/.agents/skills-archive/fixing-motion-performance/SKILL.md` |
| **Components & UX Data** | `/home/boxd/.agents/skills/shadcn/SKILL.md`<br>`/home/boxd/.agents/skills/ui-ux-pro-max/SKILL.md`<br>`/home/boxd/.agents/skills/refero-design/SKILL.md` | `/home/boxd/.agents/skills-archive/design-system-patterns/SKILL.md` |

---

## 2. The 6-Stage Premium Design Finale Protocol

Run these 6 stages in order on every greenfield build or major redesign after `sitecraft_vault_compose`:

### Stage 1 — Direction, Surface Mode & World (`charles-unslop` + `unslop` + `impeccable`)
- Declare the **Surface Mode** (`Persuade` for landing/marketing, `Operate` for app/dashboard, `Read` for docs/editorial, `Experience` for showcase/portfolio) and scale ambition accordingly.
- Write a 5-line **Direction** derived from the product (never from trends):
  1. **Product:** what it does and for whom in one plain sentence.
  2. **Character:** 2–3 concrete words (e.g., *exact, nocturnal, kinetic* — **ban** hollow words: *clean, modern, sleek, minimal, premium*).
  3. **World:** the physical/digital material the product belongs to (sets neutral tint, surface texture, and accent).
  4. **Signature Moments (1–2):** the exact places where richness lives (WebGL shader, interactive morphing CLI, pinned ScrollTrigger stage, or editorial visual).
  5. **Signature Detail (1):** one subtle recurring craft cue unique to this brand.

### Stage 2 — Subtract Before Styling (`charles-unslop` + `unslop`)
- Walk every badge, divider, subtitle, wrapper card, and icon and ask: **what breaks if this is gone?** If nothing breaks, delete it.
- Cut AI clutter: redundant dividers spacing already provides, subtitles restating headings, nested card-in-card wrappers, dual indicators for one job, and filler badges (`"Powered by AI"`, `"New ✨"`).
- **Quiet chrome, rich moments:** keep navigation, borders, and body surfaces calm so the 1–2 signature moments carry the visual weight.

### Stage 3 — Unslop & Unreasonable Craft Pass (`charles-unreasonable-craft` + `impeccable` + `emil-design-eng`)
- **Spacing & Radii:** strict 4px grid (no stray `mt-[13px]`), concentric radii (`inner = outer - padding`, min `4px`), one depth cue per surface (never stack border + shadow + ring + gradient).
- **Color & Contrast:** one world-tinted neutral ramp, three text roles, one deliberate chrome accent; kill unchosen purple gradients, gradient text, glowing blobs, and neon borders. Enforce WCAG AA `>= 4.5:1` contrast everywhere.
- **Typography & Copy:** avoid obvious default pairings; interface weights stay `400–600` (heavy weight reserved for one display hero/number); `tabular-nums` for telemetry/counters; negative tracking only on display sizes; real product copy with zero clichés or fake names (`Maya`, `Alex`, `Acme`).
- **Icons:** one consistent line icon set (`lucide-react` at uniform size/stroke) — never emoji placeholders; keep third-party brand marks crisp.

### Stage 4 — 60fps Motion & Smooth Scroll Engineering (`gsap-core` + `gsap-performance` + `lenis` + `charles-ux-animation`)
- **Single Frame-Loop Driver:** when pairing Lenis with GSAP, import `lenis/dist/lenis.css`, initialize `new Lenis({ autoRaf: false })`, drive it exclusively from `gsap.ticker.add((time) => lenis.raf(time * 1000))`, call `gsap.ticker.lagSmoothing(0)`, and sync `lenis.on('scroll', ScrollTrigger.update)` (never run two RAF loops!).
- **Composite-Only Motion:** animate `transform`, `opacity`, and `clip-path` only; clean up inside `gsap.context(() => {}, rootRef)` + `ctx.revert()`; gate WebGL `<Canvas>` loops with `IntersectionObserver`.
- **Interruptibility & Reduced Motion:** every interactive animation has a clean cancel/reset path and respects `prefers-reduced-motion: reduce`.

### Stage 5 — Accessible Component Architecture (`shadcn` + `ui-ux-pro-max`)
- Build interactive primitives (tabs, dialogs, forms, toggles, menus) with proper ARIA roles, keyboard navigation, visible `:focus-visible` outlines, and `>= 44px` touch targets styled strictly with the Vault's OKLCH tokens.

### Stage 6 — Real-Browser Frame Verification & Fresh Critique (`charles-unreasonable-craft` + SiteCraft Auditors)
- Never trust code alone — render in a real browser and visually inspect screenshots across desktop (`1440×900`), mobile (`390×844`), and active interactive/scrolled states.
- Run `sitecraft_design_inspect_spacing`, `sitecraft_design_check_comprehension`, and `sitecraft_design_check_first_visit` — fix **every** `critical` and `serious` finding, verify zero console errors and zero horizontal overflow (`scrollWidth <= innerWidth`), and do one ruthless anti-slop critique pass before presenting.
