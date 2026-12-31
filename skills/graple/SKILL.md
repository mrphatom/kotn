---
name: graple
description: "Graple Engine — independent web design studio engine, contrastive AI-slop killer, Precedence & Conflict Ledger, and GSAP/Lenis scroll-coupling auditor. Use for original website builds, redesigns, design blueprints, AI-slop ingestion, rule staging/calibration, and real-time UI auditing. Natively bridges to SiteCraft (`/sitecraft`) for live Playwright/WebGL captures and the human reference Vault, and stays strictly isolated from 1:1 clones/mirrors."
---

# Graple Engine (`/graple`)

Graple is an **independent** design-engineering and anti-slop engine that pairs natively with **`/sitecraft`** without merging into it:

- **`/graple` owns:** Full original design blueprints (WCAG-checked palettes, fluid `clamp()` type ramps, section cadence, Lenis/GSAP scroll-coupling choreography, WebGL direction, asset routing), the isolated AI-slop corpus (`~/.graple/slop-corpus/`), contrastive lift scoring (`P(feature | slop) / P(feature | human)`), the typed Precedence & Conflict Ledger (`~/.graple/rules.json`), motion failure-mode assertions, and real-time build-time auditing.
- **`/sitecraft` owns:** Live Chromium/Playwright/WebGL2 captures, 1:1 cloning & mirroring, bundle forensics, and the human reference archive (`~/.sitecraft/vault/`).

## When to Call `/graple` vs `/sitecraft`

| Task | Use |
|---|---|
| Build or redesign an original website / landing page | **`/graple`** (`graple_blueprint` → build → `graple_audit_code`), pulling human references natively from SiteCraft's Vault |
| Clone, mirror, or replicate a live URL 1:1 | **`/sitecraft`** only — set `graple mode clone` first so zero anti-slop/taste rules fire |
| Capture a new human winner URL into the Vault | **`graple sync`** / `graple capture <url>` (delegates natively to SiteCraft) or **`/sitecraft`** directly |
| Capture/log an AI-slop site or pattern | **`/graple`** (`graple_ingest_slop` / `graple add-slop`) — strictly isolated from `~/.sitecraft/vault/` |
| Ingest an unslop/craft skill without silent overrides | **`/graple`** (`graple_ingest_skill`) — logs conflicts in `~/.graple/conflicts.json` |
| Audit UI code for slop motifs + GSAP/Lenis bugs | **`/graple`** (`graple_audit_code` / `graple audit <file>`) |
| Verify live rendered spacing, WCAG, WebGL & 60fps | **`/sitecraft`** live auditors (`inspect_spacing`, `check_first_visit`, `reverse_engineer_animations`) |

## Bidirectional Native Bridge

- **Graple → SiteCraft:** Graple reads `~/.sitecraft/vault/` directly and can delegate live URL captures / index rebuilds via `node /home/boxd/graple/dist/bridge/sitecraftBridge.js` (CLI: `graple sync`, `graple capture <url>`).
- **SiteCraft → Graple:** On SiteCraft Workflow B (original builds/redesigns), hand off to `/graple` for blueprint locking and write-time slop/motion gating. On Workflow A (1:1 clones/mirrors), call `graple mode clone` to bypass Graple completely and restore `graple mode original` afterward.

## Quick Commands

```bash
# Full design blueprint from SiteCraft's 50+ human references + active rules
node /home/boxd/graple/dist/cli.js blueprint "<brief>"

# Native bridge: reindex SiteCraft's Vault or inspect shared stats
node /home/boxd/graple/dist/cli.js sync

# Native bridge: capture a new human winner URL via SiteCraft into Vault
node /home/boxd/graple/dist/cli.js capture <https://example.com>

# Audit a component file for slop motifs + Lenis/GSAP bugs
node /home/boxd/graple/dist/cli.js audit <file>

# Manage slop corpus, lift, calibration, and ledger
node /home/boxd/graple/dist/cli.js add-slop <url> <category> <feature1> [feature2...]
node /home/boxd/graple/dist/cli.js ingest-skill <name> <path>
node /home/boxd/graple/dist/cli.js lift
node /home/boxd/graple/dist/cli.js calibrate
node /home/boxd/graple/dist/cli.js ledger [list|conflicts|promote <id>]

# Clone/mirror safety toggle
node /home/boxd/graple/dist/cli.js mode [original|redesign|clone|mirror]
```

## Self-Improvement Loop (Learn From Every Correction)

Whenever the user corrects a design, layout, motion, copy, or code mistake:
- Persist it immediately with `graple_learn` (or `graple learn "<lesson>" "<fix>" [area] [scope]`).
- Repeated lessons auto-reinforce (`timesReinforced++`); supply `promoteRegex` to elevate recurring code mistakes straight into the Precedence Ledger.
- Every `graple_blueprint` pulls `learnedLessons` + `empiricalCraftModel` (computed directly from SiteCraft's Vault — never static prose) + `trainedMotionGrammar` automatically so Graple understands real award-winning mechanics and never repeats the same mistake twice.

## MCP Tools (`graple-mcp` — 23 Tools, OpenCode v2 `mcp.graple`)

`graple_blueprint` · `graple_compose` · `graple_library` · `graple_gsap` · `graple_motion_3d` · `graple_verify_page` · `graple_craft` · `graple_brain` · `graple_learn` · `graple_lessons` · `graple_audit_code` · `graple_dna` · `graple_effects` · `graple_libraries` · `graple_sync` · `graple_capture_reference` · `graple_ingest_slop` · `graple_ingest_skill` · `graple_stage_rule` · `graple_recompute_lift` · `graple_ledger_inspect` · `graple_set_mode` · `graple_calibrate`

> **Auto-Install Rule:** Whenever building a project that requires GSAP, Lenis, Three.js, or React Three Fiber, run `graple_motion_3d({ installBundle: "gsap" | "lenis" | "three" | "r3f" | "all", projectDir })` (or `graple install <bundle> <projectDir>`) automatically before writing motion/3D code.

Full reference: `/home/boxd/graple/COMMANDS.md` · Agent rules: `/home/boxd/graple/AGENTS.md`.
