# Graple Engine — Command & Tool Reference

Every command below can be run directly via CLI or triggered by telling an agent in plain English.

## Natural Language → Action Cheat Sheet

| What you tell an agent | Tool / Command it runs |
|---|---|
| "Design a hotel/SaaS/studio landing page with Graple" | `graple_blueprint` / `graple blueprint "<brief>"` |
| "Check this component for AI slop or broken scroll motion" | `graple_audit_code` / `graple audit <file>` |
| "Add this AI-slop site to Graple" | `graple_ingest_slop` / `graple add-slop <url> <cat> <features...>` |
| "Teach Graple this unslop/design skill" | `graple_ingest_skill` / `graple ingest-skill <name> <path>` |
| "Stage this new slop catcher rule from the web" | `graple_stage_rule` / `graple stage-rule <id> <title> <regex>` |
| "Recompute slop vs human lift scores" | `graple_recompute_lift` / `graple lift` |
| "Test how accurate Graple's rules are" | `graple_calibrate` / `graple calibrate` |
| "Show Graple's rules / conflicts / promote a rule" | `graple_ledger_inspect` / `graple ledger [list\|conflicts\|promote <id>]` |
| "Switch to 1:1 clone mode (turn Graple checks off)" | `graple_set_mode` / `graple mode clone` |
| "Switch back to original build mode" | `graple_set_mode` / `graple mode original` |

## CLI Commands

Prefix: `node /home/boxd/graple/dist/cli.js`

```bash
# Synthesize a complete design blueprint from SiteCraft Vault references
graple blueprint "<brief>"

# Native SiteCraft bridge: reindex Vault & inspect stats, or capture a new human winner URL
graple sync
graple capture <https://example.com>

# Compile / inspect Design DNA distilled from all SiteCraft Vault references
graple compile-dna
graple dna [category]

# Compile / inspect deep-trained System Brain (ScrollTrigger, bezier, WebGL, scroll-coupling grammar)
graple train
graple brain [category]

# Inspect empirical craft model (computed from Vault — never static prose)
graple craft [domain] [scope]

# Self-improvement loop: record user corrections / taste lessons & list learned lessons
graple learn "<lesson>" "<fix>" [area] [scope]
graple lessons [scope]

# Full Vault Reference Library (entire build of every site: tokens, sections, GSAP, Lenis, WebGL, interactions, assets)
graple library
graple library compile
graple library <slug>

# Multi-reference section composer (pick 1+ references per section: direct | combine | elevate)
graple compose "<brief>" --strategy elevate
graple compose "<brief>" --strategy combine
graple compose "<brief>" --strategy direct

# Full GSAP v3.13+ catalogue (all 24 plugins + 20 core/utils methods + recipes + Lenis sync)
graple gsap
graple gsap scroll
graple gsap search split

# Lenis, Three.js, WebGL API & React Three Fiber docs/recipes + auto-installer
graple stack [lenis|threejs|webgl|r3f]
graple install <gsap|lenis|three|r3f|all> [projectDir]

# List curated 56 motion/shader effects, 17 craft principles, and 14 free libraries
graple effects
graple libraries

# Ingest an anti-slop or craft skill (file or folder) into the Precedence Ledger
graple ingest-skill <name> <path>

# Audit a source file (exits 2 on hard-block failures; bypassed in clone/mirror mode)
graple audit <file>

# Live Playwright post-render verification gate (desktop 1440x900 + mobile 390x844 + scroll motion)
graple verify <url-or-file://>

# Add an AI-slop reference vector (isolated in ~/.graple/slop-corpus/)
graple add-slop <url> <category> <feature1> [feature2 ...]

# Stage a web-sourced slop catcher (always lands in staging first)
graple stage-rule <id> <title> <regex>

# Compute contrastive lift P(feature|slop)/P(feature|human) + co-occurrence motifs
graple lift

# Run calibration benchmark (target: >=85% TPR, <=10% FPR)
graple calibrate

# Inspect ledger rules, conflict log, or promote a calibrated staged rule
graple ledger list
graple ledger conflicts
graple ledger promote <rule-id>

# Toggle build mode (clone/mirror bypasses all Graple rules)
graple mode original
graple mode redesign
graple mode clone
graple mode mirror
```

## MCP Tools (23 Tools via `dist/mcp.js`, OpenCode v2 `mcp.graple`)

| Tool Name | Key Arguments | Purpose |
|---|---|---|
| `graple_blueprint` | `brief`, `category?`, `mode?`, `requireWebgl?` | Generates full design direction: WCAG-checked palette, fluid `clamp()` type ramp, section cadence, hero pattern, Lenis/GSAP scroll-coupling choreography, WebGL plan, effects, principles, `installCommands`, `trainedMotionGrammar`, `empiricalCraftModel`, `learnedLessons`, and open-source asset plan. |
| `graple_compose` | `brief`, `category?`, `mode?`, `strategy?`, `picks?`, `maxPerRole?` | Multi-reference section composer across the full Vault (`direct` \| `combine` \| `elevate`). |
| `graple_library` | `action` (`list`\|`get`\|`compile`), `slug?` | Reads or compiles the full build dossier of every Vault reference. |
| `graple_gsap` | `category?`, `query?` | Full GSAP v3.13+ catalogue: all 24 plugins (incl. free former-Club plugins), 20 core/utils methods, gotchas, copy-ready recipes, and canonical Lenis sync. |
| `graple_motion_3d` | `domain?`, `installBundle?`, `projectDir?` | Official docs & recipes for Lenis, Three.js, WebGL/WebGL2 API, and R3F + Drei, plus auto-installing `gsap`, `@gsap/react`, `lenis`, `three`, R3F into any project. |
| `graple_verify_page` | `url`, `waitMs?`, `ignoreMode?` | Live Playwright post-render gate: overflow, console errors, broken images, font-family count, OG/meta tags, mobile `844px` fold, computed-style slop combos, broken sticky ancestors, thin small text, and real scroll motion. |
| `graple_craft` | `domain?`, `scope?` | Queries the live empirical craft model (computed from SiteCraft Vault references). |
| `graple_brain` | `action` (`inspect`\|`compile`), `category?` | Inspects or recompiles the System Brain (`~/.graple/system-brain.json`). |
| `graple_learn` | `lesson`, `fix`, `mistake?`, `area?`, `scopes?`, `origin?`, `promoteRegex?`, `severity?` | Records a user correction/lesson (auto-reinforces repeats; optional regex promotion to ledger). |
| `graple_lessons` | `scope?`, `area?` | Lists self-learned lessons filtered by vertical or craft area. |
| `graple_dna` | `action` (`inspect`\|`compile`), `category?` | Inspects or recompiles Design DNA (`~/.graple/design-dna.json`) from all SiteCraft Vault references. |
| `graple_effects` | `category?` | Lists all 31 trained compositor-safe motion/shader effects and 15 craft principles. |
| `graple_libraries` | — | Lists all 14 curated free/open-source hero/footer/3D/CC0/standards libraries. |
| `graple_sync` | — | Native bridge: reindexes SiteCraft Vault and refreshes DNA/Brain/Craft models. |
| `graple_capture_reference` | `url` | Native bridge: captures a live human-winner URL via SiteCraft Playwright into the Vault. |
| `graple_ingest_slop` | `url`, `category`, `codeSample?`, `features?` | Records an AI-slop site into `~/.graple/slop-corpus/`. |
| `graple_ingest_skill` | `skillName`, `skillPath`, `origin?` | Merges craft/slop rules from markdown/JSON skills into the Precedence Ledger. |
| `graple_stage_rule` | `id`, `title`, `description`, `regex?`, `allOfMotif?`, `severity?`, `scopes?`, `fix?` | Stages a web-searched slop catcher pending calibration. |
| `graple_recompute_lift` | `scope?`, `minLift?` | Recomputes contrastive lift and 2-feature co-occurrence motifs. |
| `graple_ledger_inspect` | `action` (`rules`\|`conflicts`\|`promote`), `ruleId?` | Reads rules/conflicts or promotes a staged rule. |
| `graple_audit_code` | `code`, `file?`, `scope?` | Static slop-motif, CSS, copy, and GSAP/Lenis motion assertion audit (bypassed in `clone`/`mirror` mode). |
| `graple_set_mode` | `mode` (`original`\|`redesign`\|`clone`\|`mirror`) | Toggles strict 1:1 clone/mirror bypass. |
| `graple_calibrate` | `minTpr?`, `maxFpr?` | Evaluates active motif rules against slop vs human corpora. |

## Companion SiteCraft Command

If new entries are dropped into `~/.sitecraft/vault/entries/` directly, rebuild the index:

```bash
node /home/boxd/sitecraft/dist/cli.js vault reindex
```
