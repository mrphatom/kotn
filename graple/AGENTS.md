# Graple Engine — Agent Operating Rules

Read this file when working in `/home/boxd/graple/` or using Graple from any agent harness (OpenCode, Claude Code, Codex, Antigravity, Cursor).

## Core Responsibilities

1. **Before building any original or redesigned website:** run `graple_blueprint` (or `node /home/boxd/graple/dist/cli.js blueprint "<brief>"`). Build from its palette, contrast-checked polarity, fluid `clamp()` type ramp, section cadence, scroll-coupling choreography, and asset plan.
2. **While/after editing UI files:** run `graple_audit_code` (or `node /home/boxd/graple/dist/cli.js audit <file>`) and resolve every `hard-block` finding before presenting work.
3. **1:1 Clone / Mirror Isolation:** Whenever the user asks to clone, mirror, or replicate an existing URL faithfully, immediately set mode to `clone` or `mirror` (`graple_set_mode` / `graple mode clone`). Restore `original` afterward. Never apply Graple anti-slop rules to 1:1 clones.
4. **Corpus Isolation:** Never store AI-slop sites in `~/.sitecraft/vault/`. Always write slop sites to `~/.graple/slop-corpus/` via `graple_ingest_slop` or `graple add-slop`.
5. **Precedence Integrity:** Never manually concatenate anti-slop skills into a flat prompt. Use `graple_ingest_skill` or `graple_stage_rule` so conflicts are logged in `~/.graple/conflicts.json`. Web-sourced rules must start in `staging` until calibrated via `graple calibrate`.
6. **Scroll-Coupling & Auto-Install Integrity:** For any project that uses GSAP, Lenis, Three.js, or React Three Fiber, **install the required packages automatically before writing animation/3D code** (`graple install gsap <projectDir>`, `graple install lenis`, `graple install r3f`, or `graple_motion_3d({ installBundle, projectDir })`). Always import `lenis/dist/lenis.css`, pair `new Lenis({ autoRaf: false })` with `gsap.ticker.add(...)` and `gsap.ticker.lagSmoothing(0)`, cap DPR at `[1, 2]`, dispose Three.js resources, use `overflow-x: clip` (not `overflow: hidden`) on ancestors of sticky/pinned tracks, and wrap GSAP setup in `useGSAP()` / `gsap.matchMedia()` checking `(prefers-reduced-motion: no-preference)`.
7. **Verification:** After any code change to Graple, run `cd /home/boxd/graple && npm run build && npm test`.
