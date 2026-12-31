import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import {
  DESIGN_SYSTEM_CATALOG,
  escapeHtml,
  getOrUpdateDesignConfig,
  googleFontsLinkFor,
  hexToOklch,
  wcagContrast,
} from '../design/designSystems.js';
import { loadVaultEntry, searchVault } from '../vault/vaultEngine.js';

const execFileAsync = promisify(execFile);

export function parseFigmaUrl(input: string): { fileKey: string; nodeId?: string } {
  const trimmed = input.trim();
  if (!trimmed.includes('figma.com')) {
    return { fileKey: trimmed };
  }
  const u = new URL(trimmed);
  const keyMatch = u.pathname.match(/\/(?:file|design|proto|board|slides)\/([a-zA-Z0-9]+)/);
  if (!keyMatch) throw new Error(`Could not extract Figma file_key from URL: ${input}`);
  const rawNode = u.searchParams.get('node-id') || undefined;
  const nodeId = rawNode ? rawNode.replace(/-/g, ':') : undefined;
  return { fileKey: keyMatch[1], nodeId };
}

function getValidFigmaToken(explicit?: string): string | null {
  const candidates = [explicit, process.env.FIGMA_TOKEN, process.env.FIGMA_ACCESS_TOKEN];
  for (const c of candidates) {
    if (c && c.trim().length > 10 && c.trim().toUpperCase() !== 'DEPRECATED') {
      return c.trim();
    }
  }
  return null;
}

async function callRunFigma(subcommand: string, args: string[]): Promise<{ ok: boolean; data?: unknown; authHint?: string; error?: string }> {
  try {
    const { stdout } = await execFileAsync('run', ['figma', subcommand, ...args], { timeout: 30000 });
    try {
      return { ok: true, data: JSON.parse(stdout) };
    } catch {
      return { ok: true, data: stdout.trim() };
    }
  } catch (err) {
    const msg = err instanceof Error ? `${err.message} ${(err as { stderr?: string }).stderr || ''}` : String(err);
    const urlMatch = msg.match(/https?:\/\/\S+/);
    if (/not connected|auth|login|connect/i.test(msg)) {
      return {
        ok: false,
        authHint: urlMatch ? `Connect Figma via: ${urlMatch[0]}` : 'Run `run auth figma` or set FIGMA_TOKEN in your environment.',
        error: msg.trim().slice(0, 400),
      };
    }
    return { ok: false, error: msg.trim().slice(0, 400) };
  }
}

function rgbaObjToHex(c?: { r: number; g: number; b: number; a?: number }): string | null {
  if (!c || typeof c.r !== 'number') return null;
  if (typeof c.a === 'number' && c.a < 0.05) return null;
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`.toUpperCase();
}

function summarizeFigmaTree(node: Record<string, unknown>, out: { frames: Array<{ id: string; name: string; width?: number; height?: number }>; colors: Set<string>; fonts: Set<string> }, depth = 0) {
  if (!node || depth > 8) return;
  const type = String(node.type || '');
  if ((type === 'FRAME' || type === 'COMPONENT' || type === 'COMPONENT_SET') && out.frames.length < 30) {
    const box = node.absoluteBoundingBox as { width?: number; height?: number } | undefined;
    out.frames.push({
      id: String(node.id || ''),
      name: String(node.name || 'Frame'),
      width: box?.width ? Math.round(box.width) : undefined,
      height: box?.height ? Math.round(box.height) : undefined,
    });
  }
  const fills = node.fills as Array<{ type?: string; color?: { r: number; g: number; b: number; a?: number } }> | undefined;
  if (Array.isArray(fills)) {
    for (const f of fills) {
      if (f.type === 'SOLID' && f.color) {
        const hex = rgbaObjToHex(f.color);
        if (hex) out.colors.add(hex);
      }
    }
  }
  const style = node.style as { fontFamily?: string; fontSize?: number; fontWeight?: number } | undefined;
  if (style?.fontFamily) {
    out.fonts.add(`${style.fontFamily} ${style.fontWeight || 400} (${style.fontSize || 16}px)`);
  }
  const children = node.children as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(children)) {
    for (const ch of children.slice(0, 60)) summarizeFigmaTree(ch, out, depth + 1);
  }
}

// ==================== 1. INSPECT LIVE FIGMA FILE / NODE ====================

export async function inspectFigmaFile(params: {
  url_or_key: string;
  node_id?: string;
  token?: string;
  depth?: number;
}) {
  const parsed = parseFigmaUrl(params.url_or_key);
  const fileKey = parsed.fileKey;
  const nodeId = params.node_id?.replace(/-/g, ':') || parsed.nodeId;
  const token = getValidFigmaToken(params.token);

  if (token) {
    const endpoint = nodeId
      ? `https://api.figma.com/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}&depth=${params.depth ?? 3}`
      : `https://api.figma.com/v1/files/${fileKey}?depth=${params.depth ?? 2}`;
    const res = await fetch(endpoint, { headers: { 'X-Figma-Token': token } });
    if (!res.ok) throw new Error(`Figma REST API HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = (await res.json()) as Record<string, unknown>;
    const summary = { frames: [] as Array<{ id: string; name: string; width?: number; height?: number }>, colors: new Set<string>(), fonts: new Set<string>() };
    const rootDoc = (json.document as Record<string, unknown>) || (json.nodes as Record<string, { document?: Record<string, unknown> }> | undefined)?.[nodeId || '']?.document;
    if (rootDoc) summarizeFigmaTree(rootDoc, summary);

    const paletteOklch = Array.from(summary.colors)
      .slice(0, 20)
      .map((hex) => ({ hex, oklch: hexToOklch(hex).css }));

    return {
      source: 'figma-rest-api',
      fileKey,
      nodeId: nodeId || null,
      name: json.name || null,
      lastModified: json.lastModified || null,
      frames: summary.frames,
      paletteOklch,
      typographyObserved: Array.from(summary.fonts).slice(0, 20),
    };
  }

  // Fallback to boxd `run figma` integration
  const cmd = nodeId ? 'get-file-nodes' : 'get-file-json';
  const cliArgs = nodeId
    ? ['--file-key', fileKey, '--ids', nodeId]
    : ['--file-key', fileKey, '--depth', String(params.depth ?? 2)];
  const runRes = await callRunFigma(cmd, cliArgs);
  if (!runRes.ok) {
    return {
      connected: false,
      fileKey,
      nodeId: nodeId || null,
      authHint: runRes.authHint || 'Set FIGMA_TOKEN or run `run auth figma` to connect your Figma account.',
      error: runRes.error,
      offlineAlternative:
        'You can still iterate designs locally right now with sitecraft_figma_iterate (generates editable Figma-pasteable SVG artboards + PNG comparison board) and sitecraft_figma_export_tokens (W3C DTCG JSON).',
    };
  }
  return {
    source: 'boxd-run-figma',
    fileKey,
    nodeId: nodeId || null,
    data: runRes.data,
  };
}

// ==================== 2. EXPORT VAULT OR DESIGN SYSTEM -> FIGMA W3C TOKENS JSON ====================

export async function exportFigmaTokens(params: {
  vault_slug?: string;
  design_system_id?: string;
  out_path?: string;
}) {
  let name = 'sitecraft-tokens';
  let bg = '#F4F4F2';
  let surface = '#ECECE8';
  let ink = '#0E100D';
  let inkMuted = '#4A5045';
  let accent = '#2563EB';
  let accentInk = '#FFFFFF';
  let border = '#D5D8CE';
  let displayFont = 'Plus Jakarta Sans';
  let bodyFont = 'Inter';
  let monoFont = 'JetBrains Mono';
  let radii = { sm: '4px', md: '10px', lg: '16px' };
  let spacing = ['4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px'];

  if (params.vault_slug) {
    const entry = await loadVaultEntry(params.vault_slug);
    if (!entry) throw new Error(`Vault entry '${params.vault_slug}' not found.`);
    name = entry.slug;
    bg = entry.design.pageBackground || bg;
    ink = entry.design.pageText && wcagContrast(entry.design.pageText, bg) >= 4.5 ? entry.design.pageText : hexToOklch(bg).l < 0.45 ? '#F4F4F5' : '#0E100D';
    accent = entry.design.colors.find((c) => hexToOklch(c.hex).c >= 0.06)?.hex || accent;
    accentInk = wcagContrast('#0E100D', accent) >= wcagContrast('#FFFFFF', accent) ? '#0E100D' : '#FFFFFF';
    surface = entry.design.colors.find((c) => c.hex !== bg && c.roles.includes('background'))?.hex || surface;
    displayFont = entry.typography.displayFont || displayFont;
    bodyFont = entry.typography.bodyFont || bodyFont;
    monoFont = entry.typography.monoFont || monoFont;
    if (entry.design.radii[0]?.value) radii.md = entry.design.radii[0].value;
    if (entry.design.spacingScale.length > 0) {
      spacing = entry.design.spacingScale.slice(0, 8).map((s) => s.value);
    }
  } else {
    const id = params.design_system_id || DESIGN_SYSTEM_CATALOG[0].id;
    const sheet = await getOrUpdateDesignConfig({ action: 'get', projectId: id });
    const s = sheet.spec;
    name = s.id;
    bg = s.palette.bg;
    surface = s.palette.surface;
    ink = s.palette.ink;
    inkMuted = s.palette.inkMuted;
    accent = s.palette.accent;
    accentInk = s.palette.accentInk;
    border = s.palette.border;
    displayFont = s.fonts.display;
    bodyFont = s.fonts.body;
    monoFont = s.fonts.mono;
    radii = { sm: s.radius.sm, md: s.radius.md, lg: s.radius.lg };
  }

  // W3C Design Tokens Community Group (DTCG) + Tokens Studio for Figma format
  const figmaTokens = {
    $metadata: { tokenSetOrder: ['global'], generator: 'SiteCraft v4.2 Figma Bridge', source: name },
    global: {
      color: {
        bg: { $value: bg, $type: 'color', $description: hexToOklch(bg).css },
        surface: { $value: surface, $type: 'color', $description: hexToOklch(surface).css },
        ink: { $value: ink, $type: 'color', $description: hexToOklch(ink).css },
        'ink-muted': { $value: inkMuted, $type: 'color', $description: hexToOklch(inkMuted).css },
        accent: { $value: accent, $type: 'color', $description: hexToOklch(accent).css },
        'accent-ink': { $value: accentInk, $type: 'color', $description: hexToOklch(accentInk).css },
        border: { $value: border, $type: 'color', $description: hexToOklch(border).css },
      },
      fontFamily: {
        display: { $value: displayFont, $type: 'fontFamily' },
        body: { $value: bodyFont, $type: 'fontFamily' },
        mono: { $value: monoFont, $type: 'fontFamily' },
      },
      borderRadius: {
        sm: { $value: radii.sm, $type: 'dimension' },
        md: { $value: radii.md, $type: 'dimension' },
        lg: { $value: radii.lg, $type: 'dimension' },
      },
      spacing: Object.fromEntries(spacing.map((val, idx) => [`step-${idx + 1}`, { $value: val, $type: 'dimension' }])),
    },
  };

  const outPath = params.out_path || path.resolve('/tmp', `sitecraft-figma-tokens-${name}-${Date.now()}.json`);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(figmaTokens, null, 2), 'utf8');

  return {
    source: name,
    tokensJsonPath: outPath,
    googleFontsUrl: googleFontsLinkFor({ display: displayFont, body: bodyFont, mono: monoFont }),
    contrastAudit: {
      inkOnBg: { ratio: wcagContrast(ink, bg), passAA: wcagContrast(ink, bg) >= 4.5 },
      accentInkOnAccent: { ratio: wcagContrast(accentInk, accent), passAA: wcagContrast(accentInk, accent) >= 4.5 },
    },
    howToImport: 'Import tokensJsonPath directly into Figma Variables via Tokens Studio for Figma or `run figma create-modify-delete-variables`.',
    figmaTokens,
  };
}

// ==================== 3. PRE-BUILD FIGMA DESIGN ITERATION STUDIO (EDITABLE SVG ARTBOARDS + PNG BOARD) ====================

interface IterationSpec {
  id: string;
  label: string;
  vibe: string;
  bg: string;
  surface: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentInk: string;
  border: string;
  displayFont: string;
  bodyFont: string;
  radius: number;
  layoutStyle: 'split-showcase' | 'editorial-center' | 'dark-bento';
}

function buildEditableFigmaSvgArtboard(spec: IterationSpec, brand: string, headline: string, subhead: string, cta: string): string {
  const safeBrand = escapeHtml(brand);
  const safeHeadline = escapeHtml(headline.slice(0, 48));
  const safeSub = escapeHtml(subhead.slice(0, 96));
  const safeCta = escapeHtml(cta);
  const r = spec.radius;

  const isSplit = spec.layoutStyle === 'split-showcase';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900">
  <g id="Background">
    <rect width="1440" height="900" fill="${spec.bg}"/>
  </g>
  <g id="Header">
    <rect x="0" y="0" width="1440" height="84" fill="${spec.bg}"/>
    <line x1="72" y1="84" x2="1368" y2="84" stroke="${spec.border}" stroke-width="1"/>
    <text x="72" y="50" font-family="${escapeHtml(spec.displayFont)}, sans-serif" font-size="24" font-weight="700" fill="${spec.ink}">${safeBrand}</text>
    <text x="560" y="48" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="15" fill="${spec.inkMuted}">Work</text>
    <text x="640" y="48" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="15" fill="${spec.inkMuted}">Capabilities</text>
    <text x="760" y="48" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="15" fill="${spec.inkMuted}">Pricing</text>
    <rect x="1208" y="22" width="160" height="42" rx="${r}" fill="${spec.accent}"/>
    <text x="1288" y="48" text-anchor="middle" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="14" font-weight="600" fill="${spec.accentInk}">${safeCta}</text>
  </g>
  <g id="Hero">
    <rect x="72" y="136" width="190" height="30" rx="${Math.min(r, 6)}" fill="${spec.surface}" stroke="${spec.border}"/>
    <text x="88" y="156" font-family="monospace" font-size="12" fill="${spec.inkMuted}">${escapeHtml(spec.label.toUpperCase())}</text>
    <text x="72" y="246" font-family="${escapeHtml(spec.displayFont)}, sans-serif" font-size="68" font-weight="700" fill="${spec.ink}">${safeHeadline}</text>
    <text x="72" y="302" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="20" fill="${spec.inkMuted}">${safeSub}</text>
    <rect x="72" y="346" width="210" height="54" rx="${r}" fill="${spec.accent}"/>
    <text x="177" y="379" text-anchor="middle" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="16" font-weight="600" fill="${spec.accentInk}">${safeCta}</text>
    <rect x="300" y="346" width="180" height="54" rx="${r}" fill="${spec.surface}" stroke="${spec.border}"/>
    <text x="390" y="379" text-anchor="middle" font-family="${escapeHtml(spec.bodyFont)}, sans-serif" font-size="16" font-weight="600" fill="${spec.ink}">View Proof</text>
    ${
      isSplit
        ? `<rect x="780" y="136" width="588" height="360" rx="${Math.max(r, 12)}" fill="${spec.surface}" stroke="${spec.border}"/>
           <text x="1074" y="324" text-anchor="middle" font-family="monospace" font-size="15" fill="${spec.inkMuted}">Hero Visual / Interactive 3D Canvas</text>`
        : ''
    }
  </g>
  <g id="ProofCards">
    <rect x="72" y="548" width="408" height="272" rx="${Math.max(r, 10)}" fill="${spec.surface}" stroke="${spec.border}"/>
    <text x="104" y="600" font-family="monospace" font-size="13" fill="${spec.inkMuted}">01 · ARCHITECTURE</text>
    <text x="104" y="646" font-family="${escapeHtml(spec.displayFont)}, sans-serif" font-size="30" font-weight="700" fill="${spec.ink}">Measured Craft</text>
    <rect x="516" y="548" width="408" height="272" rx="${Math.max(r, 10)}" fill="${spec.surface}" stroke="${spec.border}"/>
    <text x="548" y="600" font-family="monospace" font-size="13" fill="${spec.inkMuted}">02 · MOTION &amp; SPEED</text>
    <text x="548" y="646" font-family="${escapeHtml(spec.displayFont)}, sans-serif" font-size="30" font-weight="700" fill="${spec.ink}">60fps Precision</text>
    <rect x="960" y="548" width="408" height="272" rx="${Math.max(r, 10)}" fill="${spec.surface}" stroke="${spec.border}"/>
    <text x="992" y="600" font-family="monospace" font-size="13" fill="${spec.inkMuted}">03 · CONVERSION</text>
    <text x="992" y="646" font-family="${escapeHtml(spec.displayFont)}, sans-serif" font-size="30" font-weight="700" fill="${spec.ink}">WCAG AA Verified</text>
  </g>
</svg>`;
}

export async function iterateFigmaDirections(params: {
  brand: string;
  headline: string;
  subhead: string;
  cta?: string;
  vault_slugs?: string[];
  out_dir?: string;
}) {
  const outDir = params.out_dir || path.resolve('/tmp', `sitecraft-figma-iterate-${Date.now()}`);
  await fs.mkdir(outDir, { recursive: true });
  const cta = params.cta || 'Start a Project';

  // Pick up to 3 distinct visual directions from Vault entries + verified catalog fallbacks
  const directions: IterationSpec[] = [];
  const slugs = params.vault_slugs?.length
    ? params.vault_slugs.slice(0, 3)
    : (await searchVault({ limit: 3 })).results.filter((r): r is NonNullable<typeof r> => Boolean(r)).map((r) => r.slug);

  const layoutCycle: Array<IterationSpec['layoutStyle']> = ['split-showcase', 'editorial-center', 'dark-bento'];

  for (let i = 0; i < slugs.length && directions.length < 3; i++) {
    const entry = await loadVaultEntry(slugs[i]);
    if (!entry) continue;
    const bg = entry.design.pageBackground || '#F4F4F2';
    const ink = entry.design.pageText && wcagContrast(entry.design.pageText, bg) >= 4.5 ? entry.design.pageText : hexToOklch(bg).l < 0.45 ? '#F4F4F5' : '#0E100D';
    const accent = entry.design.colors.find((c) => hexToOklch(c.hex).c >= 0.06)?.hex || '#2563EB';
    const accentInk = wcagContrast('#0E100D', accent) >= wcagContrast('#FFFFFF', accent) ? '#0E100D' : '#FFFFFF';
    const isDark = hexToOklch(bg).l < 0.45;
    directions.push({
      id: `dir-${directions.length + 1}-${entry.slug}`,
      label: `Direction ${directions.length + 1} · via ${entry.slug}`,
      vibe: entry.vibe || entry.layout.heroPattern,
      bg,
      surface: isDark ? '#181C22' : '#FFFFFF',
      ink,
      inkMuted: isDark ? '#9BA3B0' : '#4E545F',
      accent,
      accentInk,
      border: isDark ? '#2A303B' : '#D9DCD6',
      displayFont: entry.typography.displayFont || 'Plus Jakarta Sans',
      bodyFont: entry.typography.bodyFont || 'Inter',
      radius: parseInt(entry.design.radii[0]?.value || '10', 10) || 10,
      layoutStyle: layoutCycle[directions.length % layoutCycle.length],
    });
  }

  // Top up to 3 directions using curated AA systems (ensures dark + light contrast options)
  for (const cat of [DESIGN_SYSTEM_CATALOG[4], DESIGN_SYSTEM_CATALOG[1], DESIGN_SYSTEM_CATALOG[3]]) {
    if (directions.length >= 3) break;
    directions.push({
      id: `dir-${directions.length + 1}-${cat.id}`,
      label: `Direction ${directions.length + 1} · ${cat.name}`,
      vibe: cat.vibe,
      bg: cat.palette.bg,
      surface: cat.palette.surfaceRaised,
      ink: cat.palette.ink,
      inkMuted: cat.palette.inkMuted,
      accent: cat.palette.accent,
      accentInk: cat.palette.accentInk,
      border: cat.palette.border,
      displayFont: cat.fonts.display,
      bodyFont: cat.fonts.body,
      radius: parseInt(cat.radius.md, 10) || 8,
      layoutStyle: layoutCycle[directions.length % layoutCycle.length],
    });
  }

  const artboards: Array<{ id: string; label: string; svgPath: string; palette: { bg: string; ink: string; accent: string }; fonts: { display: string; body: string } }> = [];
  for (const dir of directions) {
    const svg = buildEditableFigmaSvgArtboard(dir, params.brand, params.headline, params.subhead, cta);
    const svgPath = path.join(outDir, `${dir.id}.svg`);
    await fs.writeFile(svgPath, svg, 'utf8');
    artboards.push({
      id: dir.id,
      label: dir.label,
      svgPath,
      palette: { bg: dir.bg, ink: dir.ink, accent: dir.accent },
      fonts: { display: dir.displayFont, body: dir.bodyFont },
    });
  }

  // Render a crisp side-by-side PNG comparison board via Playwright
  const boardHtmlPath = path.join(outDir, 'iteration-board.html');
  const boardPngPath = path.join(outDir, 'iteration-board.png');
  const fontUrls = Array.from(
    new Set(directions.map((d) => googleFontsLinkFor({ display: d.displayFont, body: d.bodyFont, mono: 'JetBrains Mono' })))
  );

  const boardHtml = `<!doctype html><html><head><meta charset="utf-8">
    ${fontUrls.map((u) => `<link rel="stylesheet" href="${u}">`).join('\n')}
    <style>
      body { margin:0; padding:32px; background:#111315; color:#F3F4F6; font-family:system-ui,sans-serif; }
      h1 { margin:0 0 8px; font-size:24px; }
      .sub { color:#9CA3AF; margin:0 0 24px; font-size:14px; }
      .grid { display:grid; grid-template-columns:repeat(${directions.length}, 1fr); gap:24px; }
      .frame { background:#1B1E23; border:1px solid #2D323B; border-radius:12px; padding:14px; }
      .meta { font-size:12px; color:#D1D5DB; margin-bottom:10px; display:flex; justify-content:space-between; }
      .svg-wrap svg { width:100%; height:auto; display:block; border-radius:8px; }
    </style></head><body>
    <h1>Figma Pre-Build Iteration Board — ${escapeHtml(params.brand)}</h1>
    <p class="sub">Drag any generated .svg artboard directly into Figma for editable frames &amp; text layers, then pick your winning direction before building.</p>
    <div class="grid">
      ${directions
        .map(
          (d) => `<div class="frame">
            <div class="meta"><strong>${escapeHtml(d.label)}</strong><span>${d.bg} · ${d.accent}</span></div>
            <div class="svg-wrap">${buildEditableFigmaSvgArtboard(d, params.brand, params.headline, params.subhead, cta)}</div>
          </div>`
        )
        .join('')}
    </div>
  </body></html>`;

  await fs.writeFile(boardHtmlPath, boardHtml, 'utf8');
  const { browser } = await launchCraftBrowser({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1680, height: 680 } });
    await page.goto(`file://${boardHtmlPath}`, { waitUntil: 'networkidle', timeout: 12000 }).catch(() => {});
    await page.waitForTimeout(350);
    await page.screenshot({ path: boardPngPath, fullPage: true });
  } finally {
    await browser.close();
  }

  return {
    brand: params.brand,
    outDir,
    comparisonBoardPng: boardPngPath,
    comparisonBoardHtml: boardHtmlPath,
    artboards,
    nextStep: 'Inspect comparisonBoardPng (or drag any artboards[].svgPath into Figma to iterate), then run sitecraft_figma_export_tokens and build the approved direction.',
  };
}

// ==================== 4. READ OR POST FIGMA DESIGN-REVIEW COMMENTS ====================

export async function manageFigmaComments(params: {
  action: 'list' | 'post';
  url_or_key: string;
  message?: string;
  node_id?: string;
  token?: string;
}) {
  const parsed = parseFigmaUrl(params.url_or_key);
  const fileKey = parsed.fileKey;
  const nodeId = params.node_id?.replace(/-/g, ':') || parsed.nodeId;
  const token = getValidFigmaToken(params.token);

  if (params.action === 'post' && !params.message) {
    throw new Error('Action "post" requires `message`.');
  }

  if (token) {
    if (params.action === 'list') {
      const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/comments`, {
        headers: { 'X-Figma-Token': token },
      });
      if (!res.ok) throw new Error(`Figma comments HTTP ${res.status}`);
      return { source: 'figma-rest-api', fileKey, ...(await res.json()) };
    }
    const body: Record<string, unknown> = { message: params.message };
    if (nodeId) body.client_meta = { node_id: nodeId, node_offset: { x: 0, y: 0 } };
    const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/comments`, {
      method: 'POST',
      headers: { 'X-Figma-Token': token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Figma post comment HTTP ${res.status}`);
    return { source: 'figma-rest-api', posted: true, fileKey, comment: await res.json() };
  }

  const cmd = params.action === 'list' ? 'get-comments-in-file' : 'add-comment-to-file';
  const cliArgs =
    params.action === 'list'
      ? ['--file-key', fileKey]
      : ['--file-key', fileKey, '--message', params.message || ''];
  const runRes = await callRunFigma(cmd, cliArgs);
  if (!runRes.ok) {
    return {
      connected: false,
      fileKey,
      authHint: runRes.authHint || 'Set FIGMA_TOKEN or run `run auth figma` to connect Figma comments.',
      error: runRes.error,
    };
  }
  return { source: 'boxd-run-figma', fileKey, data: runRes.data };
}
