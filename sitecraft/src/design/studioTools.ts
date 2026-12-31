import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import { escapeHtml, getOrUpdateDesignConfig, googleFontsLinkFor } from './designSystems.js';

// ==================== 1. ICON ENGINE (DETECT, FIND, INSTALL WITH FULL SVG->JSX CONVERSION) ====================

const ICON_LIBRARIES = [
  { id: 'lucide', name: 'Lucide Icons', style: 'Clean 2px rounded geometric stroke — ideal for modern SaaS & React/Tailwind', npm: 'lucide-react', iconifyPrefix: 'lucide' },
  { id: 'phosphor', name: 'Phosphor Icons', style: '6 weights (thin to duotone) — editorial, warm, flexible craft', npm: '@phosphor-icons/react', iconifyPrefix: 'ph' },
  { id: 'tabler', name: 'Tabler Icons', style: 'Crisp 1.5–2px technical strokes — 5,000+ developer & dashboard icons', npm: '@tabler/icons-react', iconifyPrefix: 'tabler' },
  { id: 'heroicons', name: 'Heroicons', style: 'Tailwind Labs official solid/outline/mini icons', npm: '@heroicons/react', iconifyPrefix: 'heroicons' },
  { id: 'remix', name: 'Remix Icon', style: 'Neutral open-source line & fill icons for enterprise apps', npm: '@remixicon/react', iconifyPrefix: 'ri' },
  { id: 'solar', name: 'Solar Icons', style: 'Modern soft-rounded linear & bold-duotone icons for consumer apps', npm: '@iconify-json/solar', iconifyPrefix: 'solar' },
  { id: 'radix', name: 'Radix Icons', style: 'Ultra-crisp 15×15px precision UI icons for dense pro tools', npm: '@radix-ui/react-icons', iconifyPrefix: 'radix-icons' },
];

const SVG_ATTR_MAP: Array<[RegExp, string]> = [
  [/\bclass=/g, 'className='],
  [/\bstroke-width=/g, 'strokeWidth='],
  [/\bstroke-linecap=/g, 'strokeLinecap='],
  [/\bstroke-linejoin=/g, 'strokeLinejoin='],
  [/\bstroke-miterlimit=/g, 'strokeMiterlimit='],
  [/\bstroke-dasharray=/g, 'strokeDasharray='],
  [/\bstroke-dashoffset=/g, 'strokeDashoffset='],
  [/\bstroke-opacity=/g, 'strokeOpacity='],
  [/\bfill-rule=/g, 'fillRule='],
  [/\bfill-opacity=/g, 'fillOpacity='],
  [/\bclip-rule=/g, 'clipRule='],
  [/\bclip-path=/g, 'clipPath='],
  [/\bstop-color=/g, 'stopColor='],
  [/\bstop-opacity=/g, 'stopOpacity='],
  [/\bvector-effect=/g, 'vectorEffect='],
  [/\s+xmlns:xlink="[^"]*"/g, ''],
  [/\s+xml:space="[^"]*"/g, ''],
  [/\bxlink:href=/g, 'xlinkHref='],
];

function svgToJsx(svg: string): string {
  let out = svg.trim();
  for (const [rx, rep] of SVG_ATTR_MAP) out = out.replace(rx, rep);
  return out.replace(/<svg([^>]*)>/i, '<svg$1 aria-hidden="true" {...props}>');
}

export async function manageIcons(params: {
  action: 'detect' | 'find_library' | 'find_icons' | 'install';
  manifestContent?: string;
  query?: string;
  libraryId?: string;
  names?: string[];
  format?: 'svg' | 'react';
  targetDir?: string;
}) {
  if (params.action === 'detect') {
    const content = params.manifestContent || '';
    const detected = ICON_LIBRARIES.filter((lib) => content.includes(lib.npm) || content.includes(lib.id));
    return {
      detected: detected.map((d) => ({ id: d.id, name: d.name, npm: d.npm })),
      recommendation: detected.length > 0 ? `Keep using ${detected[0].name}` : 'No icon library detected — Lucide (`lucide-react`) or Phosphor recommended.',
    };
  }

  if (params.action === 'find_library') {
    const q = (params.query || '').toLowerCase();
    const ranked = ICON_LIBRARIES.map((lib) => {
      const hay = `${lib.id} ${lib.name} ${lib.style}`.toLowerCase();
      let score = 1;
      for (const w of q.split(/\s+/).filter((x) => x.length > 2)) {
        if (hay.includes(w)) score += 3;
      }
      return { ...lib, score };
    }).sort((a, b) => b.score - a.score);
    return { query: params.query, libraries: ranked.slice(0, 5) };
  }

  if (params.action === 'find_icons') {
    const lib = ICON_LIBRARIES.find((l) => l.id === params.libraryId) || ICON_LIBRARIES[0];
    const q = encodeURIComponent(params.query || 'arrow');
    const url = `https://api.iconify.design/search?query=${q}&prefix=${lib.iconifyPrefix}&limit=16`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Iconify search HTTP ${res.status}`);
    const data = (await res.json()) as { icons?: string[]; total?: number };
    return {
      libraryId: lib.id,
      prefix: lib.iconifyPrefix,
      query: params.query,
      total: data.total ?? 0,
      icons: (data.icons || []).map((full) => ({
        fullName: full,
        name: full.includes(':') ? full.split(':')[1] : full,
        svgUrl: `https://api.iconify.design/${full.replace(':', '/')}.svg`,
      })),
    };
  }

  const lib = ICON_LIBRARIES.find((l) => l.id === params.libraryId) || ICON_LIBRARIES[0];
  const names = params.names || [];
  const format = params.format || 'react';
  const installed: Array<{ name: string; filePath?: string; code: string }> = [];

  if (params.targetDir) await fs.mkdir(params.targetDir, { recursive: true });

  for (const rawName of names.slice(0, 20)) {
    const iconName = rawName.includes(':') ? rawName.split(':')[1] : rawName;
    const svgUrl = `https://api.iconify.design/${lib.iconifyPrefix}/${iconName}.svg`;
    const res = await fetch(svgUrl);
    if (!res.ok) continue;
    const svg = (await res.text()).trim();
    const pascal =
      iconName
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join('') + 'Icon';

    const code =
      format === 'svg'
        ? svg
        : `import React from 'react';\n\nexport function ${pascal}(props: React.SVGProps<SVGSVGElement>) {\n  return (\n    ${svgToJsx(svg)}\n  );\n}\n`;

    let filePath: string | undefined;
    if (params.targetDir) {
      filePath = path.join(params.targetDir, format === 'svg' ? `${iconName}.svg` : `${pascal}.tsx`);
      await fs.writeFile(filePath, code, 'utf8');
    }
    installed.push({ name: iconName, filePath, code });
  }

  return { libraryId: lib.id, format, installedCount: installed.length, installed };
}

// ==================== 2. PERSISTENT TEAM DESIGN RULES ====================

const DEFAULT_RULES_PATH = path.join(os.homedir(), '.gemini', 'config', 'sitecraft-team-rules.md');

export async function manageTeamRules(params: {
  action: 'get' | 'propose' | 'set';
  markdown?: string;
  rule?: string;
  why?: string;
  where?: string;
  filePath?: string;
  replaceExisting?: boolean;
}) {
  const target = params.filePath || DEFAULT_RULES_PATH;

  if (params.action === 'get') {
    try {
      const content = await fs.readFile(target, 'utf8');
      return { filePath: target, exists: true, markdown: content };
    } catch {
      return { filePath: target, exists: false, markdown: '' };
    }
  }

  if (params.action === 'propose') {
    const draft = `- **Rule:** ${params.rule || ''}\n  - **Where:** ${params.where || 'All UI'}\n  - **Why:** ${params.why || ''}\n`;
    return {
      status: 'proposed',
      draftMarkdown: draft,
      nextStep: 'Show this rule to the user; once approved, call sitecraft_design_team_rules with action="set".',
    };
  }

  await fs.mkdir(path.dirname(target), { recursive: true });
  let prev = '';
  if (!params.replaceExisting) {
    prev = await fs.readFile(target, 'utf8').catch(() => '');
  }
  const next = prev
    ? `${prev.trimEnd()}\n\n${(params.markdown || '').trim()}\n`
    : `# SiteCraft Team Design Rules\n\n${(params.markdown || '').trim()}\n`;
  await fs.writeFile(target, next, 'utf8');
  return { status: 'saved', filePath: target, bytes: Buffer.byteLength(next, 'utf8') };
}

// ==================== 3. PRODUCT FEATURE MAP (.sitecraft/feature-map.json) ====================

export async function manageFeatureMap(params: {
  action: 'init' | 'read' | 'upsert' | 'remove';
  projectDir?: string;
  product?: string;
  feature?: string;
  flow?: string;
  files?: string[];
}) {
  const baseDir = params.projectDir || process.cwd();
  const mapPath = path.join(baseDir, '.sitecraft', 'feature-map.json');

  type FeatureMapDoc = { product: string; updatedAt: string; features: Record<string, { flow: string; files: string[] }> };
  let doc: FeatureMapDoc = { product: params.product || path.basename(baseDir), updatedAt: new Date().toISOString(), features: {} };
  try {
    doc = JSON.parse(await fs.readFile(mapPath, 'utf8')) as FeatureMapDoc;
  } catch {}

  if (params.action === 'read') {
    return { mapPath, ...doc };
  }

  if (params.action === 'upsert' && params.feature) {
    doc.features[params.feature] = { flow: params.flow || '', files: params.files || [] };
  } else if (params.action === 'remove' && params.feature) {
    delete doc.features[params.feature];
  }

  doc.updatedAt = new Date().toISOString();
  await fs.mkdir(path.dirname(mapPath), { recursive: true });
  await fs.writeFile(mapPath, JSON.stringify(doc, null, 2), 'utf8');
  return { mapPath, saved: true, ...doc };
}

// ==================== 4. TOKEN-TRUE STUDIO ASSETS (REAL GOOGLE FONTS + ESCAPED HTML) ====================

export async function makeStudioAsset(params: {
  format: 'slides' | 'sales-page' | 'social-image';
  company: string;
  offer: string;
  headline?: string;
  website?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  proof?: string[];
  designSystemId?: string;
  outDir?: string;
}) {
  const sheet = await getOrUpdateDesignConfig({
    action: 'get',
    projectId: params.designSystemId || 'kinetic-obsidian-lime',
  });
  const s = sheet.spec;
  const gFonts = googleFontsLinkFor(s.fonts);
  const outDir = params.outDir || `/tmp/sitecraft-asset-${params.format}-${Date.now()}`;
  await fs.mkdir(outDir, { recursive: true });

  const htmlPath = path.join(outDir, `${params.format}.html`);
  const pngPath = path.join(outDir, `${params.format}.png`);
  const pdfPath = path.join(outDir, `${params.format}.pdf`);

  const company = escapeHtml(params.company);
  const offer = escapeHtml(params.offer);
  const headline = escapeHtml(params.headline || `${params.company} — ${params.offer}`);
  const website = escapeHtml(params.website || '');
  const ctaLabel = escapeHtml(params.ctaLabel || 'Start a Fit Call');
  const ctaUrl = escapeHtml(params.ctaUrl || '#');
  const proofs = (params.proof?.length
    ? params.proof
    : ['Direct 1:1 senior engineering', '100% client-owned code & accounts', 'Measured Core Web Vitals & conversion tracking']
  ).map(escapeHtml);

  let html = '';
  let viewport = { width: 1200, height: 630 };

  if (params.format === 'social-image') {
    viewport = { width: 1200, height: 627 };
    html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${gFonts}"><style>
      ${sheet.cssVars}
      body { margin:0; width:1200px; height:627px; background:${s.palette.ink}; color:${s.palette.bg}; font-family:var(--font-sans); display:flex; flex-direction:column; justify-content:space-between; padding:64px; box-sizing:border-box; }
      .tag { display:inline-block; padding:8px 16px; border-radius:${s.radius.sm}; background:${s.palette.accent}; color:${s.palette.accentInk}; font-weight:700; font-size:14px; letter-spacing:.1em; text-transform:uppercase; font-family:var(--font-mono); }
      h1 { font-family:var(--font-display); font-size:68px; line-height:0.98; margin:24px 0 16px; max-width:18ch; }
      p { font-size:23px; opacity:.84; max-width:46ch; margin:0; line-height:1.4; }
      .foot { display:flex; justify-content:space-between; align-items:center; border-top:1px solid rgba(255,255,255,.18); padding-top:22px; font-size:17px; }
    </style></head><body>
      <div><span class="tag">${company}</span><h1>${headline}</h1><p>${offer}</p></div>
      <div class="foot"><span style="font-family:var(--font-mono);opacity:.75">${website}</span><span style="color:${s.palette.accent};font-weight:700">${ctaLabel} &rarr;</span></div>
    </body></html>`;
  } else if (params.format === 'slides') {
    viewport = { width: 1280, height: 720 };
    const slides = [
      { n: '01', title: headline, body: offer },
      { n: '02', title: 'What Breaks Conversion Today', body: 'Slow templates, unclear mobile booking paths, and unmeasured traffic cost high-intent leads every week.' },
      { n: '03', title: 'How We Engineer It', body: proofs.join(' · ') },
      { n: '04', title: 'Transparent Scope & Ownership', body: 'Fixed milestones, written sign-off before launch, and 100% ownership of repositories, domains, and analytics.' },
      { n: '05', title: ctaLabel, body: `${company} · ${ctaUrl !== '#' ? ctaUrl : website}` },
    ];
    html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${gFonts}"><style>
      ${sheet.cssVars}
      body { margin:0; background:${s.palette.bg}; color:${s.palette.ink}; font-family:var(--font-sans); }
      .slide { width:1280px; height:720px; padding:72px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between; page-break-after:always; border-bottom:2px solid ${s.palette.border}; }
      .slide:nth-child(even) { background:${s.palette.ink}; color:${s.palette.bg}; }
      .num { font-family:var(--font-mono); font-size:15px; color:${s.palette.accent}; background:${s.palette.ink}; border:1px solid ${s.palette.accent}; display:inline-block; padding:6px 12px; border-radius:${s.radius.sm}; }
      h1 { font-family:var(--font-display); font-size:68px; line-height:0.98; max-width:18ch; margin:0; }
      p { font-size:25px; line-height:1.45; max-width:44ch; opacity:.86; }
    </style></head><body>
      ${slides.map((sl) => `<section class="slide"><div><span class="num">${sl.n} / 05</span></div><div><h1>${sl.title}</h1><p>${sl.body}</p></div><div style="font-size:14px;opacity:.65;font-family:var(--font-mono)">${company} · ${website}</div></section>`).join('')}
    </body></html>`;
  } else {
    viewport = { width: 1200, height: 1400 };
    html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${gFonts}"><style>
      ${sheet.cssVars}
      body { margin:0; background:${s.palette.bg}; color:${s.palette.ink}; font-family:var(--font-sans); padding:64px; }
      .wrap { max-width:960px; margin:0 auto; }
      .eyebrow { font-family:var(--font-mono); font-size:13px; text-transform:uppercase; letter-spacing:.14em; color:${s.palette.inkMuted}; font-weight:700; }
      h1 { font-family:var(--font-display); font-size:64px; line-height:1.0; margin:14px 0 18px; }
      .sub { font-size:21px; line-height:1.5; color:${s.palette.inkMuted}; max-width:56ch; }
      .grid { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; margin:40px 0; }
      .card { background:${s.palette.surfaceRaised}; border:1px solid ${s.palette.border}; border-radius:${s.radius.lg}; padding:24px; font-size:16px; line-height:1.45; }
      .cta { display:inline-block; padding:16px 28px; background:${s.palette.accent}; color:${s.palette.accentInk}; border-radius:${s.radius.md}; font-weight:700; text-decoration:none; font-size:18px; }
    </style></head><body><div class="wrap">
      <div class="eyebrow">${company} · Tailored Proposal</div>
      <h1>${headline}</h1>
      <p class="sub">${offer}</p>
      <div class="grid">${proofs.map((pr, i) => `<div class="card"><div style="font-family:var(--font-mono);font-weight:700;margin-bottom:8px;color:${s.palette.inkMuted}">0${i + 1}</div>${pr}</div>`).join('')}</div>
      <a class="cta" href="${ctaUrl}">${ctaLabel} &rarr;</a>
    </div></body></html>`;
  }

  await fs.writeFile(htmlPath, html, 'utf8');
  const { browser } = await launchCraftBrowser({ headless: true });
  try {
    const page = await browser.newPage({ viewport });
    await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.screenshot({ path: pngPath, fullPage: params.format !== 'slides' });
    if (params.format !== 'social-image') {
      await page.pdf({ path: pdfPath, width: `${viewport.width}px`, height: `${viewport.height}px`, printBackground: true });
    }
  } finally {
    await browser.close();
  }

  return {
    format: params.format,
    designSystem: s.id,
    htmlPath,
    pngPath,
    ...(params.format !== 'social-image' ? { pdfPath } : {}),
  };
}

// ==================== 5. COMPLETE 57-TOOL SEMANTIC ROUTER ====================

const TOOL_INDEX: Array<{ name: string; tags: string; summary: string }> = [
  // 1-12 Reverse Engineering Core
  { name: 'sitecraft_rebuild_brief', tags: 'clone rebuild mirror full brief zip webgl gsap lenis css offline', summary: 'Complete live capture + REBUILD.md + capture.zip + verify_rebuild.mjs' },
  { name: 'sitecraft_get_capture_result', tags: 'job id resume capture result status brief', summary: 'Retrieve metadata & paths for a completed capture job_id' },
  { name: 'sitecraft_reverse_engineer_full', tags: 'full single page capture dom assets animations webgl structured data', summary: 'Single-call combined DOM, tokens, assets, animations & WebGL capture' },
  { name: 'sitecraft_reverse_engineer_dom', tags: 'dom html structure headings landmarks links forms svg ssr rendered', summary: 'Extract rendered DOM hierarchy, headings, landmarks, links, forms & inline SVGs' },
  { name: 'sitecraft_reverse_engineer_animations', tags: 'gsap scrolltrigger lenis motion keyframes raf timing easing scrub', summary: 'Extract GSAP, Lenis, bundle forensics, 60fps rAF timing & scroll-motion diffs' },
  { name: 'sitecraft_reverse_engineer_webgl', tags: 'webgl webgl2 shaders glsl threejs uniforms canvas 3d fbo instancing', summary: 'Capture active/custom GLSL shaders, uniforms, FBO stats, canvas PNGs' },
  { name: 'sitecraft_extract_scene_graph', tags: 'threejs r3f scene graph gltf 3d meshes lights camera pbr export', summary: 'Extract live Three.js/R3F scene graph + export glTF 2.0' },
  { name: 'sitecraft_reverse_engineer_assets', tags: 'assets catalog download images fonts videos 3d glb hdr scripts styles', summary: 'Catalog and download all webpage assets with HTTP metadata' },
  { name: 'sitecraft_extract_assets', tags: 'extract assets images fonts svg models download local', summary: 'Discover and download webpage images, fonts, SVGs & 3D models locally' },
  { name: 'sitecraft_extract_site_profile', tags: 'profile survey stack headers frameworks robots sitemap tokens fonts', summary: 'Fast single-load executive site profile survey' },
  { name: 'sitecraft_extract_design_system', tags: 'design system tokens colors fonts typography spacing radii shadows easings', summary: 'Extract complete rendered design system tokens from a live URL' },
  { name: 'sitecraft_extract_source_maps', tags: 'source maps map typescript jsx original code recover bundles', summary: 'Discover and recover original source files from exposed .map files' },
  // 13-16 Code & Page Analyzers
  { name: 'sitecraft_analyze_css', tags: 'css coverage unused bytes selectors media queries custom properties', summary: 'Audit rendered CSS coverage ratio, rules, media queries & variables' },
  { name: 'sitecraft_analyze_html', tags: 'html seo accessibility wcag semantic landmarks frameworks ssr', summary: 'Audit HTML for SEO readiness, WCAG checks, semantics & frameworks' },
  { name: 'sitecraft_analyze_javascript', tags: 'javascript js bundles size libraries fingerprint react next vue three gsap', summary: 'Inspect JS bundle sizes and fingerprint 17+ frameworks/libraries' },
  { name: 'sitecraft_analyze_page_state', tags: 'page state title jsonld computed styles links snapshot', summary: 'Fast live snapshot of title, JSON-LD, computed styles & links' },
  // 17-20 Interactions, Screenshots, Diff & Palette
  { name: 'sitecraft_interact_with_page', tags: 'hover click mouse cursor follower verify behavior live screenshots', summary: 'Run real hover/click/scroll actions with PNG screenshots & style diffs' },
  { name: 'sitecraft_take_screenshot', tags: 'screenshot png fullpage viewport mobile desktop scroll', summary: 'Capture desktop, mobile, or full-page PNG screenshot' },
  { name: 'sitecraft_compare_screenshots', tags: 'diff pixelmatch visual compare regression heatmap screenshot', summary: 'Pixel-by-pixel visual diff with similarity % and diff PNG' },
  { name: 'sitecraft_extract_color_palette', tags: 'image color palette dominant hex rgb quantize photo', summary: 'Extract dominant hex/RGB color palette from any image URL or file' },
  // 21-25 Scrape, Crawl, Map & Cache
  { name: 'sitecraft_scrape_url', tags: 'scrape markdown html json text content fetch', summary: 'Scrape a single URL into clean Markdown, HTML, or JSON' },
  { name: 'sitecraft_batch_scrape', tags: 'batch scrape multiple urls parallel sitemap', summary: 'Scrape multiple URLs in parallel batches' },
  { name: 'sitecraft_map_site', tags: 'map site routes urls robots sitemap links discover', summary: 'Discover all site URLs via robots.txt, sitemap.xml & rendered links' },
  { name: 'sitecraft_crawl_site', tags: 'crawl site multi page spider all pages', summary: 'Crawl multiple pages of a site with real browser rendering' },
  { name: 'sitecraft_cache_invalidate', tags: 'cache clear invalidate refresh reset', summary: 'Clear cached SiteCraft results by namespace, URL, or all' },
  // 26-34 Data, OCR, Docs & Search
  { name: 'sitecraft_extract_structured_data', tags: 'jsonld schema opengraph twitter cards microdata seo', summary: 'Extract JSON-LD, Microdata, OpenGraph & Twitter Card metadata' },
  { name: 'sitecraft_extract_contacts', tags: 'contacts emails phones addresses lead info', summary: 'Extract emails, phone numbers (Luhn-filtered) & addresses' },
  { name: 'sitecraft_extract_socials', tags: 'socials twitter x github linkedin instagram youtube tiktok', summary: 'Extract social media profile links from a webpage' },
  { name: 'sitecraft_ocr_image', tags: 'ocr image text canvas screenshot tesseract read pixels', summary: 'Extract text baked into images or canvas screenshots via local Tesseract OCR' },
  { name: 'sitecraft_ocr_document', tags: 'ocr pdf scanned document pages tesseract', summary: 'Extract text from scanned PDF documents using page rasterization + OCR' },
  { name: 'sitecraft_parse_pdf', tags: 'pdf parse text extract document structure', summary: 'Fast structural PDF text & metadata extraction (no OCR)' },
  { name: 'sitecraft_analyze_spreadsheet', tags: 'spreadsheet csv xlsx excel google sheets rows columns', summary: 'Parse CSV, XLSX, or Google Sheets URLs into headers & sample rows' },
  { name: 'sitecraft_search_web', tags: 'search web google duckduckgo query results links', summary: 'Search the web locally and return structured titles, URLs & snippets' },
  { name: 'sitecraft_search_deep', tags: 'deep search research scrape top results markdown', summary: 'Search the web and scrape top N results in parallel' },
  // 35-37 Native Persistent Playwright
  { name: 'sitecraft_playwright_open', tags: 'playwright persistent session cdp attach browser stateful', summary: 'Launch or CDP-attach a persistent hooked Playwright session' },
  { name: 'sitecraft_playwright_exec', tags: 'playwright step wheel click hover evaluate inspect_webgl sample_raf', summary: 'Execute multi-step Playwright actions inside an open session' },
  { name: 'sitecraft_playwright_close', tags: 'playwright close session console errors network', summary: 'Close a persistent Playwright session and return console/network telemetry' },
  // 38-57 Local Design-Engineering Suite
  { name: 'sitecraft_design_ui_principle', tags: 'ui principle visual hierarchy typography color oklch spacing motion dark mode', summary: 'Load visual UI craft principles on demand' },
  { name: 'sitecraft_design_ux_principle', tags: 'ux principle flow forms clarity cognitive load mobile onboarding', summary: 'Load UX behavior & product-flow principles on demand' },
  { name: 'sitecraft_design_get_guide', tags: 'guide threejs react-native swiftui dashboard landing-page shopify widget sales remotion', summary: 'Load platform/task implementation guide' },
  { name: 'sitecraft_design_review_rules', tags: 'review rules wcag accessibility audit checklist visual animation content', summary: 'Load deterministic UI/WCAG/motion/content review rules' },
  { name: 'sitecraft_design_inspect_spacing', tags: 'spacing alignment touch target overlap overflow contrast wcag geometry mobile', summary: 'Measure real rendered DOM spacing, overlaps, jitter, overflow & WCAG contrast' },
  { name: 'sitecraft_design_check_comprehension', tags: 'comprehension copy clarity mom test 15 second test cta jargon phone slide', summary: 'Run 5-test comprehension + team-rules audit on copy or JSX/HTML' },
  { name: 'sitecraft_design_review_dashboard', tags: 'dashboard review source app shell placeholder data tabular-nums', summary: 'Deterministically audit dashboard JSX/TSX source code' },
  { name: 'sitecraft_design_review_svg', tags: 'svg icon illustration viewbox stroke render 16px 24px 48px', summary: 'Audit SVG icon/illustration geometry and render light/dark PNG sheets' },
  { name: 'sitecraft_design_check_first_visit', tags: 'first visit ux walk persona keyboard mobile reduced motion dark', summary: 'Run 5 Playwright first-visit persona walks on a live URL' },
  { name: 'sitecraft_design_extract_oklch', tags: 'oklch brand tokens extract url css palette contrast rgb hsl', summary: 'Extract a live URL or CSS into an OKLCH token sheet + WCAG audit' },
  { name: 'sitecraft_design_find_system', tags: 'find design system catalog theme style palette font pairing', summary: 'Search curated production design systems by product brief' },
  { name: 'sitecraft_design_create_system', tags: 'create custom design system project tokens tailwind', summary: 'Generate & save a custom project design system with OKLCH tokens' },
  { name: 'sitecraft_design_get_kit', tags: 'kit react html tailwind-v4 css primitives components tokens', summary: 'Return ready-to-drop Tailwind v4/React/HTML kit for a design system' },
  { name: 'sitecraft_design_preview_system', tags: 'preview design system html png swatches specimen', summary: 'Render a visual HTML + Playwright PNG specimen of a design system' },
  { name: 'sitecraft_design_config', tags: 'get set design config override tokens colors radius fonts', summary: 'Read or update saved project design-token config' },
  { name: 'sitecraft_design_icons', tags: 'icons lucide phosphor tabler heroicons detect search install svg react', summary: 'Detect, search (Iconify), and install clean SVG/React JSX icons' },
  { name: 'sitecraft_design_team_rules', tags: 'team rules persist propose save brand guidelines banned words', summary: 'Read, propose, or persist standing team design rules' },
  { name: 'sitecraft_design_feature_map', tags: 'feature map flows files product architecture', summary: 'Maintain .sitecraft/feature-map.json mapping features to flows & files' },
  { name: 'sitecraft_design_make_asset', tags: 'slides deck sales page social image linkedin pdf png', summary: 'Render token-true slides, sales pages, or social images to HTML/PNG/PDF' },
  { name: 'sitecraft_design_search_tools', tags: 'search tools find router which tool', summary: 'Semantic router across all 68 SiteCraft tools' },
  // 58-64 Persistent Structural Reference Vault
  { name: 'sitecraft_vault_save', tags: 'vault save memorize log store reference url capture_dir slug tags vibe rating favorite', summary: 'Save or enrich a website reference dossier + thumbnails in ~/.sitecraft/vault/' },
  { name: 'sitecraft_vault_get', tags: 'vault get dossier inspect single site slug tokens motion webgl', summary: 'Retrieve full memorized dossier & thumbnail paths for one Vault slug' },
  { name: 'sitecraft_vault_search', tags: 'vault search list references memorized sites gsap webgl lenis layout rating favorites', summary: 'Search memorized reference websites by tags, category, stack, mode, rating, or pattern' },
  { name: 'sitecraft_vault_patterns', tags: 'vault patterns library heroes typography colors gradients spacing gsap webgl micro-interactions', summary: 'Mine cross-site reusable design/motion/WebGL patterns across the entire Vault' },
  { name: 'sitecraft_vault_compare', tags: 'vault compare side by side diff sites palette typography motion webgl', summary: 'Compare 2–5 memorized Vault sites side by side across tokens, motion & WebGL' },
  { name: 'sitecraft_vault_compose', tags: 'vault compose blueprint synthesize combine mix anti-slop build without url tailwind theme', summary: 'Synthesize a multi-site blueprint + Tailwind v4 @theme CSS from Vault references' },
  { name: 'sitecraft_vault_manage', tags: 'vault manage stats curate tag rate favorite delete prune', summary: 'Inspect Vault stats, update tags/rating/favorites, or delete entries' },
  // 65-68 Secondary Figma Integration
  { name: 'sitecraft_figma_inspect', tags: 'figma inspect url file node frames tokens typography oklch rest run', summary: 'Inspect a Figma file or node (REST API or run figma) for frames, colors & type' },
  { name: 'sitecraft_figma_export_tokens', tags: 'figma export tokens dtcg w3c tokens studio variables vault design system', summary: 'Export Vault or Design System tokens to Figma W3C DTCG / Tokens Studio JSON' },
  { name: 'sitecraft_figma_iterate', tags: 'figma iterate directions artboards svg board mockup pre-build compare', summary: 'Generate 3 editable Figma-pasteable SVG artboards + PNG comparison board before building' },
  { name: 'sitecraft_figma_comment', tags: 'figma comment review feedback post list node', summary: 'Read or post design-review comments onto a Figma file or node' },
];

export function searchSitecraftTools(task: string, limit = 6) {
  const words = task.toLowerCase().split(/[^a-z0-9-]+/).filter((w) => w.length > 1);
  const ranked = TOOL_INDEX.map((t) => {
    const hay = `${t.name} ${t.tags} ${t.summary}`.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (t.name.includes(w)) score += 5;
      else if (t.tags.includes(w)) score += 3;
      else if (hay.includes(w)) score += 1;
    }
    return { ...t, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const fallback = TOOL_INDEX.map((t) => ({ ...t, score: 0 }));
  return {
    task,
    totalIndexedTools: TOOL_INDEX.length,
    matches: (ranked.length > 0 ? ranked : fallback).slice(0, limit).map(({ name, summary, score }) => ({ name, summary, score })),
  };
}
