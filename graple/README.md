# Graple Engine

Graple Engine is a web design studio engine and anti-slop enforcement layer designed to run **alongside SiteCraft**.

- **SiteCraft** stays the neutral capture, 1:1 cloning/mirroring, and human-reference archive (`~/.sitecraft/vault/`, 50+ real websites).
- **Graple** handles full web design blueprint synthesis, isolated AI-slop tracking (`~/.graple/slop-corpus/`), contrastive lift scoring (`P(feature | slop) / P(feature | human)`), a typed Precedence & Conflict Ledger (`~/.graple/rules.json`), GSAP/Lenis motion failure assertions, and real-time write-time auditing.

## Quick Start

### 1. Run via CLI (Works in Any Harness or Shell)

```bash
node /home/boxd/graple/dist/cli.js blueprint "Architectural studio portfolio with scroll-linked imagery"
node /home/boxd/graple/dist/cli.js audit /path/to/Hero.tsx
node /home/boxd/graple/dist/cli.js ledger list
node /home/boxd/graple/dist/cli.js ledger conflicts
node /home/boxd/graple/dist/cli.js lift
node /home/boxd/graple/dist/cli.js calibrate
```

### 2. Run as an MCP Server (OpenCode, Claude Code, Codex, Antigravity, Cursor)

Add this entry to your harness's MCP configuration:

```json
{
  "graple": {
    "type": "local",
    "command": ["node", "/home/boxd/graple/dist/mcp.js"]
  }
}
```

### 3. OpenCode Write-Time Plugin

Already installed at `/home/boxd/.config/opencode/plugins/graple.ts`. It runs after UI file writes (`*.tsx`, `*.jsx`, `*.html`, `*.css`, `*.scss`, `*.vue`, `*.svelte`, `*.astro`), skips test/build directories and files over `200KB`, appends mandatory fix notices on slop/motion issues, and bypasses completely when mode is `clone` or `mirror`.

## Data Layout

| Path | Purpose |
|---|---|
| `~/.sitecraft/vault/entries/` | Human-winner reference archive (read-only to Graple) |
| `~/.sitecraft/vault/index.json` | Indexed catalog used by `blueprint` and `lift` |
| `~/.graple/vault-library.json` | Full per-site build dossiers (tokens, sections, GSAP, Lenis, WebGL, interactions, assets) for multi-reference composition |
| `~/.graple/design-dna.json` | Compiled per-site Design Secrets & vertical playbooks from SiteCraft Vault |
| `~/.graple/system-brain.json` | Deep-trained GSAP/Lenis/ScrollTrigger, hover bezier, WebGL uniform & scroll-coupling grammar |
| `~/.graple/craft-model.json` | Global empirical craft model (ratios, co-occurrences, per-site studies — never static prose) |
| `~/.graple/lessons.json` | Self-learned user corrections & taste feedback (auto-reinforced on repeat) |
| `~/.graple/rules.json` | Precedence Ledger (`active`, `staging`, `demoted`, `disabled`) |
| `~/.graple/conflicts.json` | Conflict & staging audit log |
| `~/.graple/slop-corpus/` | Isolated AI-slop feature vectors (never mixed into SiteCraft Vault) |
| `~/.graple/mode.json` | Active build mode (`original`, `redesign`, `clone`, `mirror`) |

## Build & Test

```bash
cd /home/boxd/graple
npm run build
npm test
```

See [COMMANDS.md](./COMMANDS.md) for every CLI/MCP command and [AGENTS.md](./AGENTS.md) for agent operating rules.
