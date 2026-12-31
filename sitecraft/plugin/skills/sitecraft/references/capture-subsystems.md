# SiteCraft v4.2 Capture Subsystems Reference

Complete reference of every capture subsystem, exact v4.2 MCP tool names, on-disk artifact paths, and layer-specific traps.

---

## 1. Site Profile & Stack Fingerprint
- **Tools:** `sitecraft_extract_site_profile`, `sitecraft_analyze_javascript`, `sitecraft_analyze_html`
- **On-disk file:** `analysis/runtime.json`
- **Captures:** HTTP response headers, detected libraries (`GSAP`, `ScrollTrigger`, `Lenis`, `Three.js`, `React Three Fiber`, `Framer Motion`, `Lottie`, `Tailwind CSS`), framework payloads (`__NEXT_DATA__`, `__NUXT__`, `astro-island`, React Fiber), canvas/SVG/video counts, word count, scroll height, `robots.txt`, and sitemaps.
- **When to use:** Always run `sitecraft_extract_site_profile` first on an unknown URL to decide whether you need `sitecraft_reverse_engineer_webgl`, `sitecraft_reverse_engineer_animations`, or a full `sitecraft_rebuild_brief`.

---

## 2. DOM, SSR vs. Rendered HTML & Inline SVGs
- **Tools:** `sitecraft_reverse_engineer_dom`, `sitecraft_analyze_page_state`
- **On-disk files:** `original/server.html`, `original/rendered.html`, `index.html`, `analysis/dom.json`
- **Captures:** Pre-JS HTTP HTML (`server.html`), post-JS hydrated DOM (`rendered.html`), localized `index.html` (with longest-URL-first safe asset rewriting), headings (`H1`–`H6`), ARIA landmarks, internal/external links, form inputs, JSON-LD, and inline `<svg>` inventory (`viewBox`, dimensions, path count, `hasMaskOrClip`).
- **Trap:** Diffing `server.html` vs `rendered.html` immediately shows whether content is SSR/SSG or client-rendered SPA.

---

## 3. Applied CSS Coverage (`styles/used.css`)
- **Tools:** `sitecraft_rebuild_brief` (writes `styles/used.css`), `sitecraft_analyze_css` (coverage ratio + media queries + `:root` variables)
- **Captures:** Exact used CSS byte ranges via CDP `page.coverage.startCSSCoverage()`, prepended with extracted `@font-face` blocks and rewritten local `url(...)` paths.
- **Trap:** Coverage captures the initial viewport + resting state; cross-check `analysis/responsive.json` and `analysis/interaction-states.json` for breakpoint and hover rules.

---

## 4. Design System, CSS Color 4 (OKLCH/OKLAB) & Typography
- **Tools:** `sitecraft_extract_design_system`, `sitecraft_design_extract_oklch`
- **On-disk file:** `analysis/design-tokens.json`
- **Captures:**
  - `:root` / `:host` CSS custom properties (`--*`)
  - Exact `pageBackground` & `pageText` resolved from `body`/`html` via Chromium's native 1×1 canvas CSS Color 4 engine (handles Tailwind v4 `oklab()`, `oklch()`, `lab()`, `color(display-p3 ...)`, `color-mix()`)
  - Frequency-ranked color palette (`hex`, `rgba`, `roles: text|background|border`)
  - Loaded `document.fonts`, `@font-face` rules, and `licensedHostWarnings` (flags Typekit/Monotype/Hoefler)
  - Rendered typography scale (`h1`–`h4`, `p`, `a`, `button`, `nav`)
  - Spacing scale, border radii, box shadows, CSS easings/durations, z-index layers, real `@media` breakpoints, and top-level section bounding boxes.

---

## 5. Animations: GSAP, ScrollTrigger, Lenis, Bundle Forensics & 60fps rAF
- **Tool:** `sitecraft_reverse_engineer_animations`
- **On-disk files:** `analysis/animations.json`, `analysis/scroll-motion.json`, `analysis/bundle-forensics.json`, `analysis/raf-timing.json`, `motion-frames/frame-XX-YYpct.png`
- **Captures:**
  - Runtime `gsap.to`/`from`/`fromTo`/`set` calls & `ScrollTrigger.getAll()` (when global)
  - **Bundle Forensics (`bundle-forensics.json`):** Static scan of ES-bundled JS chunks recovering GSAP plugins (`ScrollTrigger`, `SplitText`, `Flip`, `Draggable`, `Observer`, `CustomEase`), exact easings (`power3.out`, `expo.inOut`), durations, ScrollTrigger configs, Lenis configs, Three.js materials, and Post-Processing passes (`EffectComposer`, `UnrealBloomPass`, `ChromaticAberration`, `DepthOfField`, `Noise/FilmGrain`)
  - **60fps rAF Timing (`raf-timing.json`):** Real wheel-scroll `requestAnimationFrame` delta curves (`keyframesCount`, `observedDurationMs`, `measuredFps`, `first`/`mid`/`last` transforms)
  - **Stable Scroll-Motion Diffs (`scroll-motion.json`):** Tags up to 240 tracked nodes with persistent `data-sc-track` IDs (zero index drift on DOM mutation), physically scrolls through N stops with `scroll` event dispatch, captures `motion-frames/*.png`, and diffs `transform`, `opacity`, and `clipPath`.

---

## 6. Hover, Click, Cursor & Persistent Playwright Verification
- **Tools:** `sitecraft_interact_with_page` (one-shot multi-step actions: `hover`, `click`, `move_mouse`, `scroll`, `wheel`, `type`, `fill`, `press`, `select`, `wait`), `sitecraft_playwright_open` / `sitecraft_playwright_exec` / `sitecraft_playwright_close` (stateful sessions or `cdp_url` attach with `set_viewport`, `emulate_media`, `inspect_webgl`, `sample_raf`, `get_console`)
- **On-disk file:** `analysis/interaction-states.json` (automated hover probe during `sitecraft_rebuild_brief`)
- **Key rule:** Always confirm interactive effects live against the original URL before implementing.

---

## 7. WebGL2, Active/Custom GLSL Shaders, Three.js Scene Graphs & Live glTF 2.0
- **Tools:** `sitecraft_reverse_engineer_webgl`, `sitecraft_extract_scene_graph`
- **On-disk files:** `analysis/webgl.json`, `analysis/scene-graph.json`, `models/scene/scene.gltf` + `scene.bin`, `shaders/shader_<id>_{vert|frag}.glsl`, `screenshots/webgl-canvas-*.png`
- **Captures:**
  - WebGL/WebGL2 contexts (`width × height`, `drawCalls`, linked vs active programs) with forced `preserveDrawingBuffer: true` for crisp canvas PNGs
  - GPU pipeline telemetry (`totalFboPasses`, `totalInstancedDraws`, `maxInstanceCount`, `gpuTexturesCount`, `totalUploadedBufferKb`)
  - Active vs dead (`usedInActiveProgram`) AND custom vs boilerplate (`isCustomShader`) GLSL shader flags
  - Sampled runtime uniforms (`programId`, `name`, `setter`, `sampleValue`)
  - Live Three.js / React Three Fiber scene graphs captured via `Map.prototype.set` + `WeakMap.prototype.set` traps (works even in 100% minified ES bundles without `window.THREE`)
  - Live glTF 2.0 export (`models/scene/scene.gltf` + `scene.bin`) across all live scenes with world transform matrices (`matrixWorld`), `POSITION`, `NORMAL`, `TEXCOORD_0` UVs, and PBR metallic/roughness materials.

---

## 8. Responsive Ladder, Dark Mode & Page Transitions
- **Tool:** `sitecraft_rebuild_brief`
- **On-disk files:** `analysis/responsive.json`, `screenshots/responsive-{1440x900,768x1024,390x844}.png`, `screenshots/responsive-dark-1440x900.png`, `screenshots/page-transition-after.png`, `verify_rebuild.mjs`
- **Captures:** Horizontal overflow checks (`overflowX`), computed layout diffs across breakpoints, dark-mode preview, internal route transition probe, and a ready-to-run `verify_rebuild.mjs` Playwright verification script.

---

## 9. Assets, Source Maps, OCR, Docs & Multi-Page Mapping
- **Tools:** `sitecraft_reverse_engineer_assets`, `sitecraft_extract_assets`, `sitecraft_extract_source_maps` (recovers external `.map`, `//# sourceMappingURL`, AND inline base64 source maps), `sitecraft_ocr_image`, `sitecraft_ocr_document`, `sitecraft_parse_pdf`, `sitecraft_analyze_spreadsheet`, `sitecraft_map_site` (recursively parses `<sitemapindex>` + optional `include_external`), `sitecraft_crawl_site`.
