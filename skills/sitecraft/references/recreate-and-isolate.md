# Whole-Site Rebuild & Single-Element Isolation Playbook (SiteCraft v4.2)

## 1. Serving a Captured Bundle Locally

```bash
python3 /home/boxd/.agents/skills/sitecraft/scripts/serve_capture.py <capture_dir> 8811
```

Opens at `http://localhost:8811` with proper MIME types for `.glb`, `.gltf`, `.hdr`, `.woff2`, `.webp`, `.avif`, `.glsl`, CORS headers, and automatic relative JS chunk import repair.

### Debugging Checklist (Top-to-Bottom)
1. **Console 404s on JS chunks or assets:** Check `analysis/manifest.json` and confirm paths resolve under `./assets/`, `./fonts/`, `./models/`.
2. **Blank WebGL canvas with no JS error:** Inspect console via `sitecraft_playwright_exec({ action: "get_console" })` for `THREE.WebGLProgram: Shader Error`. Never use GLSL reserved identifiers (`sample`, `patch`, `flat`, `filter`, `input`, `output`, `centroid`).
3. **Scroll animations look frozen:** Sync Lenis `raf` to GSAP `ScrollTrigger.update` (`gsap.ticker.add`) and call `ScrollTrigger.refresh()` after `document.fonts.ready`.
4. **Hover state looks missing in screenshot:** Confirm with `sitecraft_interact_with_page` `styleDiffs` or `sitecraft_playwright_exec` (`hover` + `evaluate`) — synthetic cursors can reset between frames.

---

## 2. Whole-Site Rebuild Workflow (React + Vite + Tailwind v4 + Three/GSAP)

Follow `<outDir>/REBUILD.md` strictly in dependency order:

1. **Scaffold OKLCH tokens first:** Convert `analysis/design-tokens.json` (`cssVariables`, `pageBackground`, `pageText`, top `colors`, `fonts.scale`, `spacingScale`, `radii`, `easingsAndDurations`) — or run `sitecraft_design_extract_oklch` — into `@theme` / `:root` tokens in `src/index.css`.
2. **Fonts & licenses:** Check `fonts.licensedHostWarnings`. Never self-host paid Typekit/Monotype binaries; pair open-license Google/OFL webfonts with `font-display: swap` and `<link rel="preload">`.
3. **DOM & Section Skeleton:** Mirror vertical cadence and bounding heights from `layoutSections` in `analysis/design-tokens.json` and semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`) from `analysis/dom.json`.
4. **Applied CSS & Responsive Reflow:** Use `styles/used.css` and `analysis/responsive.json` so desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) reflow with zero horizontal overflow (`overflow-x: clip`).
5. **Motion & Scroll Choreography:**
   - Wire Lenis with the parameters found in `analysis/animations.json` / `analysis/bundle-forensics.json`.
   - Reproduce scroll tracks from `analysis/scroll-motion.json`, `analysis/raf-timing.json`, and `motion-frames/` using clean GSAP ScrollTrigger (respecting `prefers-reduced-motion: reduce`).
   - Add hover/focus/press states from `analysis/interaction-states.json`.
6. **WebGL & 3D:**
   - Gate every `<Canvas>` with `IntersectionObserver` (`frameloop={isVisible ? 'always' : 'demand'}`) and `dpr={[1, 1.5]}`.
   - Inspect `analysis/scene-graph.json`, `models/scene/scene.gltf`, and only the active custom shaders (`usedInActiveProgram: true && isCustomShader: true`) in `analysis/webgl.json`. Write clean original GLSL/Three.js code reproducing the visual behavior.
7. **Automated Verification & Finishing Gate:**
   - Run `node <outDir>/verify_rebuild.mjs <http://localhost:PORT>` (or `sitecraft_compare_screenshots` / `scripts/diff_screenshots.py`) against desktop and mobile reference PNGs.
   - Run `sitecraft_design_inspect_spacing` + `sitecraft_design_check_comprehension` + `sitecraft_design_check_first_visit` on your local preview URL and fix every `critical` and `serious` finding.

---

## 3. Isolating a Single Section or Effect

When the user only wants one hero, navbar, shader backdrop, hover morph, or scroll reveal:

1. **Locate the subtree** in `original/rendered.html` (grep by heading text, `id`, or distinctive class).
2. **Slice its CSS** from `styles/used.css` plus the `:root` custom properties it references from `analysis/design-tokens.json`. Preserve its parent flex/grid positioning context.
3. **Copy only its assets** from `assets/`, `fonts/`, or `models/` using `analysis/manifest.json`.
4. **Reproduce its single motion/interaction track:**
   - *Hover / magnetic button:* Read its entry in `analysis/interaction-states.json` + confirm live via `sitecraft_interact_with_page`.
   - *Scroll reveal / parallax:* Read its before→after transforms/opacity in `analysis/scroll-motion.json` + `analysis/bundle-forensics.json` and reimplement cleanly with GSAP ScrollTrigger or CSS scroll-driven animations.
   - *WebGL / shader backdrop:* Inspect only active `isCustomShader: true` shaders + sampled uniforms in `analysis/webgl.json` + `screenshots/webgl-canvas-*.png`, then write a clean standalone Three.js / WebGL2 component.
   - *SVG morph / icon animation:* Pull the `<svg>` geometry from `original/rendered.html` and validate with `sitecraft_design_review_svg`.
5. **Verify standalone** on a minimal host page at `1440×900` and `390×844` with `sitecraft_design_inspect_spacing` before handing off.
