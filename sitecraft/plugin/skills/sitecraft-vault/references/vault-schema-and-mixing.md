# SiteCraft Vault: Schema, Taxonomy & Multi-Site Pattern-Mixing Playbook

## 1. Persistent On-Disk Layout (`~/.sitecraft/vault/`)

```text
~/.sitecraft/vault/
├── index.json                  # Fast searchable catalog (rating, favorite, category, subcategories, tags, fonts, colors, flags)
├── preferences.json            # Self-improving category-scoped user taste preferences (rule, categories[], whenToApply, avoidWhen)
├── entries/
│   └── <slug>.json             # Complete additive architectural dossier per memorized site
└── thumbs/
    ├── <slug>-desktop.png      # Permanent 1440x900 visual thumbnail (survives /tmp cleanup)
    └── <slug>-mobile.png       # Permanent 390x844 mobile thumbnail
```

Each `entries/<slug>.json` stores:
- **Curation:** `category`, `subcategories[]`, `rating` (1–5), `favorite`, `tags`, `vibe`, `strengths`, `notes`, `thumbnails`
- **Stack:** `libraries`, `frameworkPayloads`, `scrollHeight`, `wordCount`, `canvasCount`, `svgCount`, `videoCount`
- **Design:** `pageBackground`, `pageText`, `:root` `cssVariables`, top `colors` (hex + OKLCH + roles), `gradients`, `radii`, `shadows`, `spacingScale`, real `breakpointsDetected`, CSS `easingsAndDurations`
- **Typography:** `displayFont`, `bodyFont`, `monoFont`, `licensedHostWarnings`, rendered `scale` (`h1`–`h4`, `p`, `a`, `button`, `nav`)
- **Layout:** `heroPattern`, `sectionCount`, `sections` (rects, display/position, headings), `headings`, `landmarks`, `inlineSvgCount`
- **Motion:** `lenisDetected` + `lenisOptions`, `pinSpacerCount`, `gsapPlugins`, `gsapEasings`, `gsapDurations`, `scrollTriggerConfigs`, `keyframes`, `scrollMotionHighlights`, `rafSampleCount`, measured `interactions`
- **WebGL:** `enginesDetected`, `contextsCount`, `totalDrawCalls`, `customShaderCount`, `activeShaderCount`, `postProcessingPasses`, `threeMaterials`, `shaderUniformNames`, `sampleUniforms`, `sceneSummary`, `gpuStats`, `gltfPath`

---

## 2. Standard Tag Taxonomy (Keep Vault Searchable at 100+ Sites)

When enriching entries via `sitecraft_vault_save` or `sitecraft_vault_manage`:
- **15 Canonical Native Categories (Primary `category` + Secondary `subcategories[]`):**
  `web3`, `ai`, `saas`, `devtools`, `fintech`, `studio`, `portfolio`, `ecommerce`, `food`, `hospitality`, `climate`, `healthcare`, `editorial`, `gaming`, `real-estate` (aliases like `crypto`/`solana` → `web3`, `restaurant`/`culinary` → `food`, `hotel`/`travel` → `hospitality`, `eco`/`solar` → `climate`, `agency` → `studio` normalize automatically)
- **Visual Aesthetic:** `swiss-grid`, `warm-cream`, `obsidian-dark`, `acid-lime`, `glass-refraction`, `brutalist`, `minimal-luxury`, `editorial-serif`
- **Layout & Hero:** `webgl-kinetic-display`, `split-grid-showcase`, `oversized-editorial-type`, `bento-grid`, `sticky-sidebar`, `horizontal-rail`, `full-bleed-video`
- **Motion & Tech:** `gsap-scrub`, `gsap-splittext`, `lenis-smooth-scroll`, `threejs-r3f`, `custom-shaders`, `post-processing`, `micro-interactions`, `magnetic-cta`

---

## 3. Multi-Site Pattern-Mixing Cohesion Rules (Zero Frankenstein Clashes)

When `sitecraft_vault_compose` combines patterns from 2–4 different sites:

1. **One Token Source of Truth (`tokens_from`):** Lock `bg`, `surface`, `ink`, `accent`, gradients, and font pairing to ONE primary reference (or adapt its OKLCH lightness ratios to the user's brand). Never splice two competing accent palettes.
2. **One Corner & Density Grammar:** Standardize `border-radius` (`0–4px` Swiss/editorial vs `8–12px` SaaS vs `16–24px` consumer) and `4px/8px` spacing scale across every borrowed section.
3. **Match Motion Energy to Domain:**
   - *Fintech / Healthcare / B2B SaaS:* Crisp `140–220ms` `cubic-bezier(0.22, 1, 0.36, 1)` hover/press states, subtle scroll opacity reveals, NO heavy scroll-jacking.
   - *Creative Studio / 3D Product Launch / Gaming:* Lenis inertia (`lerp: 0.08–0.12`), GSAP ScrollTrigger scrub/pinning, kinetic display headings, and `IntersectionObserver`-gated WebGL `<Canvas>`.
4. **Compatibility Matrix:**
   - ✅ **Mixes cleanly:** Editorial typography + Swiss grid + subtle CSS micro-interactions; Warm cream palette + Bento cards + clean GSAP entrance; Dark obsidian tokens + Three.js shader hero + Lenis smooth scroll.
   - ❌ **Avoid clashing:** Brutalist `0px` sharp borders + soft `24px` consumer pill cards; Heavy neon WebGL bloom + clinical healthcare booking form; Paid Typekit fonts copied verbatim (always swap to open-license Google/OFL equivalents).
5. **Original Expression Always:** Reuse factual measurements (OKLCH ratios, spacing scales, easing curves, section rhythm) — write 100% original copy, brand assets, and GLSL shader code.
