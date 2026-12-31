import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { BundleForensicsReport } from '../extractors/bundleForensics.js';
import type { DeepWebGLResult } from '../extractors/webglDeep.js';
import { googleFontsLinkFor, hexToOklch, wcagContrast } from '../design/designSystems.js';
import type { FullCaptureResult } from '../types.js';

export const VAULT_ROOT = path.join(os.homedir(), '.sitecraft', 'vault');
export const VAULT_ENTRIES_DIR = path.join(VAULT_ROOT, 'entries');
export const VAULT_THUMBS_DIR = path.join(VAULT_ROOT, 'thumbs');
export const VAULT_INDEX_PATH = path.join(VAULT_ROOT, 'index.json');
export const VAULT_PREFERENCES_PATH = path.join(VAULT_ROOT, 'preferences.json');

export type PreferenceArea =
  | 'hero'
  | 'navbar'
  | 'buttons'
  | 'typography'
  | 'layout'
  | 'motion'
  | 'interactive'
  | 'footer'
  | 'colors'
  | 'general';

export interface VaultPreference {
  id: string;
  rule: string;
  categories: string[]; // Canonical native category IDs (or ['global'] only when truly universal)
  area: PreferenceArea;
  whenToApply: string;
  avoidWhen?: string;
  sourceExample?: string;
  confidence: 'confirmed' | 'observed';
  timesApplied: number;
  createdAt: string;
  updatedAt: string;
}

export interface VaultCategoryDefinition {
  id: string;
  label: string;
  aliases: string[];
  keywords: RegExp;
  nativeDesignCue: string;
}

export const VAULT_CATEGORIES: VaultCategoryDefinition[] = [
  {
    id: 'web3',
    label: 'Web3 / Crypto / Protocols',
    aliases: ['crypto', 'solana', 'defi', 'blockchain', 'protocol', 'dao', 'wallet', 'onchain'],
    keywords: /\b(web3|solana|crypto|defi|blockchain|protocol|on-chain|onchain|ipfs|nft|wallet|token|dao|zk|rollup|\.sol)\b/i,
    nativeDesignCue: 'High-contrast obsidian/chalk polarity, monospace technical telemetry, interactive protocol diagrams, WebGL orbital shaders.',
  },
  {
    id: 'ai',
    label: 'AI / Frontier Tech',
    aliases: ['llm', 'agents', 'ml', 'artificial-intelligence', 'frontier'],
    keywords: /\b(ai|llm|agent|neural|gpt|inference|model|machine learning|autonomous|copilot)\b/i,
    nativeDesignCue: 'Precision typography, live interactive prompt/CLI sandboxes, clean dark/light polarity, scrubbed ScrollTrigger showcases.',
  },
  {
    id: 'saas',
    label: 'SaaS / B2B & Productivity Apps',
    aliases: ['b2b', 'app', 'platform', 'productivity', 'dashboard', 'software', 'freelance'],
    keywords: /\b(saas|workspace|dashboard|analytics|crm|workflow|freelancer|all-in-one|platform|subscription|b2b)\b/i,
    nativeDesignCue: 'Clear value hierarchy, real UI frames, tactile bento/horizontal feature cards, crisp 140–220ms transitions.',
  },
  {
    id: 'devtools',
    label: 'Developer Tools / CLIs / Infra',
    aliases: ['dev', 'cli', 'api', 'sdk', 'infra', 'infrastructure', 'open-source', 'cloud'],
    keywords: /\b(cli|sdk|api|developer|devtools|deploy|ci\/cd|github|open source|hosting|edge|runtime|database)\b/i,
    nativeDesignCue: 'Monospace command bars, live terminal previews, copy-ready snippets, zero fluff, razor-sharp hairline borders.',
  },
  {
    id: 'fintech',
    label: 'Fintech / Banking / Payments',
    aliases: ['finance', 'bank', 'banking', 'payments', 'treasury', 'trading', 'investing'],
    keywords: /\b(fintech|bank|banking|payment|treasury|trading|invest|wealth|card|checkout|ledger|billing)\b/i,
    nativeDesignCue: 'Trust-forward contrast, tabular numerals, calm structured grids, restrained motion without scroll-jacking.',
  },
  {
    id: 'studio',
    label: 'Creative Studios & Agencies',
    aliases: ['agency', 'creative-studio', 'design-studio', 'lab', 'production'],
    keywords: /\b(studio|agency|creative|design lab|interactive builds|multidisciplinary|branding|art direction)\b/i,
    nativeDesignCue: 'Expressive display type, Lenis inertia, GSAP ScrollTrigger choreography, custom WebGL/Three.js scenes.',
  },
  {
    id: 'portfolio',
    label: 'Personal Portfolios & Showcases',
    aliases: ['personal', 'designer', 'engineer', 'artist', 'showcase'],
    keywords: /\b(portfolio|personal site|case study|independent designer|creative developer|freelance designer)\b/i,
    nativeDesignCue: 'Distinctive typographic voice, curated project rails, signature micro-interactions, minimal chrome.',
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce / DTC & Retail',
    aliases: ['shop', 'store', 'dtc', 'retail', 'commerce', 'consumer', 'fashion'],
    keywords: /\b(shop|store|storefront|ecommerce|e-commerce|cart|checkout|catalog|merch|retail|brand|collection)\b/i,
    nativeDesignCue: 'Product-first photography, clear variant/price hierarchy, fast add-to-cart feedback, editorial lookbook cadence.',
  },
  {
    id: 'food',
    label: 'Food & Beverage / Restaurants',
    aliases: ['restaurant', 'culinary', 'cafe', 'bakery', 'beverage', 'cpg', 'dining'],
    keywords: /\b(food|foods|restaurant|culinary|cafe|coffee|bakery|menu|dining|snack|kitchen|chef|drink|beverage)\b/i,
    nativeDesignCue: 'Appetizing warm palettes, expressive condensed/serif headlines, tactile packaging & menu showcases, clear ordering CTAs.',
  },
  {
    id: 'hospitality',
    label: 'Hospitality / Hotels & Travel',
    aliases: ['hotel', 'resort', 'travel', 'booking', 'stays', 'luxury-travel'],
    keywords: /\b(hotel|resort|hospitality|suite|rooms|booking|stay|travel|concierge|boutique hotel|lodge)\b/i,
    nativeDesignCue: 'Atmospheric photography, editorial serif + display pairing, calm luxury pacing, unobtrusive reservation bar.',
  },
  {
    id: 'climate',
    label: 'Climate / Energy / Impact Funds',
    aliases: ['eco', 'sustainability', 'energy', 'solar', 'impact', 'fund', 'clean-tech'],
    keywords: /\b(climate|solar|eco|sustainability|renewable|carbon|clean energy|impact fund|green|environment)\b/i,
    nativeDesignCue: 'Grounded natural/chalk canvases, framed rounded editorial containers, transparent impact metrics, calm authority.',
  },
  {
    id: 'healthcare',
    label: 'Healthcare / Biotech / Wellness',
    aliases: ['health', 'medical', 'clinic', 'biotech', 'wellness', 'fitness', 'care'],
    keywords: /\b(health|healthcare|clinic|medical|patient|wellness|biotech|therapy|telehealth|care|fitness)\b/i,
    nativeDesignCue: 'High readability, WCAG AA+ contrast, calm reassuring surfaces, accessible forms and clear next steps.',
  },
  {
    id: 'editorial',
    label: 'Editorial / Media & Publications',
    aliases: ['media', 'magazine', 'news', 'journal', 'blog', 'publishing', 'culture'],
    keywords: /\b(editorial|magazine|journal|publication|news|essay|culture|archive|reading|newsletter)\b/i,
    nativeDesignCue: 'Strong typographic scale, generous line-height & measure, structured grid framing, minimal distracting motion.',
  },
  {
    id: 'gaming',
    label: 'Gaming & Interactive Worlds',
    aliases: ['game', 'games', 'esports', '3d-world', 'entertainment'],
    keywords: /\b(game|gaming|esports|play|character|world|arena|studio game|interactive 3d|steam)\b/i,
    nativeDesignCue: 'Full-bleed WebGL/canvas worlds, bold kinetic typography, audio/visual feedback, high-contrast HUD cues.',
  },
  {
    id: 'real-estate',
    label: 'Real Estate & Architecture',
    aliases: ['architecture', 'property', 'interior', 'proptech', 'housing'],
    keywords: /\b(real estate|architecture|architect|property|residence|interior|apartments|listings|development)\b/i,
    nativeDesignCue: 'Spatial photography, Swiss/architectural hairlines, floorplan & spec clarity, calm luxury motion.',
  },
];

const CATEGORY_ALIAS_MAP = new Map<string, string>();
for (const def of VAULT_CATEGORIES) {
  CATEGORY_ALIAS_MAP.set(def.id, def.id);
  for (const a of def.aliases) CATEGORY_ALIAS_MAP.set(a.toLowerCase(), def.id);
}

export function normalizeCategory(input?: string | null): string | undefined {
  if (!input) return undefined;
  const cleaned = input.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!cleaned) return undefined;
  return CATEGORY_ALIAS_MAP.get(cleaned) || cleaned;
}

const BROAD_UMBRELLA_CATEGORIES = new Set(['saas', 'ecommerce', 'studio', 'editorial']);

export function inferCategoryFromText(text: string): { category: string; subcategories: string[] } {
  const hay = (text || '').toLowerCase();
  const scored: Array<{ id: string; score: number; specificity: number }> = [];
  for (const def of VAULT_CATEGORIES) {
    const re = new RegExp(def.keywords.source, 'gi');
    const uniqueMatches = new Set<string>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(hay)) !== null) {
      uniqueMatches.add(m[0].toLowerCase());
    }
    if (uniqueMatches.size > 0) {
      const specificity = BROAD_UMBRELLA_CATEGORIES.has(def.id) ? 0 : 1;
      // Domain-specific verticals get a modest boost so e.g. "bakery storefront" -> food (not ecommerce)
      // and "fintech treasury B2B platform" -> fintech (not saas)
      scored.push({
        id: def.id,
        score: uniqueMatches.size * 2 + specificity,
        specificity,
      });
    }
  }
  if (scored.length === 0) return { category: 'general', subcategories: [] };
  scored.sort((a, b) => (b.score - a.score) || (b.specificity - a.specificity));
  return { category: scored[0].id, subcategories: scored.slice(1, 3).map((s) => s.id) };
}

export interface VaultEntry {
  slug: string;
  url: string;
  hostname: string;
  title: string;
  description: string;
  capturedAt: string;
  updatedAt: string;
  captureDirs: string[];
  thumbnails: {
    desktop?: string;
    mobile?: string;
  };
  category: string;
  subcategories?: string[];
  rating: number; // 1–5 craft score (default 3; 5 = standout reference)
  favorite: boolean;
  mode: 'dark' | 'light' | 'unknown';
  tags: string[];
  vibe: string;
  strengths: string[];
  notes: string[];
  stack: {
    libraries: string[];
    frameworkPayloads: string[];
    scrollHeight: number;
    wordCount: number;
    canvasCount: number;
    svgCount: number;
    videoCount: number;
  };
  design: {
    pageBackground: string | null;
    pageText: string | null;
    cssVariables: Record<string, string>;
    colors: Array<{ hex: string; oklch: string; roles: string[]; count: number }>;
    gradients: Array<{ value: string; count: number }>;
    radii: Array<{ value: string; count: number }>;
    shadows: Array<{ value: string; count: number }>;
    spacingScale: Array<{ value: string; count: number }>;
    breakpointsDetected: number[];
    easingsAndDurations: {
      easings: Array<{ value: string; count: number }>;
      durations: Array<{ value: string; count: number }>;
    };
  };
  typography: {
    displayFont: string | null;
    bodyFont: string | null;
    monoFont: string | null;
    loadedFontsCount: number;
    licensedHostWarnings: string[];
    scale: Array<{
      tag: string;
      fontFamily: string;
      fontSize: string;
      fontWeight: string;
      lineHeight: string;
      letterSpacing: string;
      sample: string;
    }>;
  };
  layout: {
    heroPattern: string;
    sectionCount: number;
    sections: Array<{
      index: number;
      tag: string;
      id: string;
      rect: { x: number; y: number; width: number; height: number };
      display: string;
      position: string;
      heading: string;
    }>;
    headings: Array<{ level: number; text: string }>;
    landmarks: Array<{ tag: string; role: string; ariaLabel: string }>;
    inlineSvgCount: number;
  };
  motion: {
    lenisDetected: boolean;
    lenisOptions: Record<string, unknown> | null;
    pinSpacerCount: number;
    gsapPlugins: string[];
    gsapEasings: string[];
    gsapDurations: number[];
    scrollTriggerConfigs: string[];
    scrollCouplingCurves?: Array<{
      selector: string;
      tag: string;
      classification: string;
      velocityRatio: number;
      plateauSteps: number;
      ancestorOverflowHidden: boolean;
      hasStickyAncestor: boolean;
      scrollSpanPct: [number, number];
    }>;
    gsapCallsCount: number;
    keyframes: Array<{ name: string; body: string }>;
    scrollMotionHighlights: Array<{
      scrollPct: number;
      changedCount: number;
      samples: Array<{
        selector: string;
        transformBefore: string;
        transformAfter: string;
        opacityBefore: string;
        opacityAfter: string;
      }>;
    }>;
    rafSampleCount: number;
    interactions: Array<{
      selector: string;
      tag: string;
      text: string;
      cursor: string;
      transition: string;
      changes: Record<string, { before: string; after: string }>;
    }>;
  };
  webgl: {
    enginesDetected: string[];
    contextsCount: number;
    totalDrawCalls: number;
    customShaderCount: number;
    activeShaderCount: number;
    postProcessingPasses: string[];
    threeMaterials: string[];
    shaderUniformNames: string[];
    sampleUniforms: Array<{ name: string; setter: string; sampleValue: unknown }>;
    sceneSummary: Array<{
      canvasSize: string;
      totalMeshes: number;
      totalTriangles: number;
      lightsCount: number;
      camera?: { type: string; fov?: number; position?: number[] };
    }>;
    gpuStats?: {
      totalFboPasses: number;
      totalInstancedDraws: number;
      maxInstanceCount: number;
      totalUploadedBufferKb: number;
      gpuTexturesCount: number;
    };
    gltfPath?: string;
  };
}

export interface VaultIndexItem {
  slug: string;
  url: string;
  hostname: string;
  title: string;
  updatedAt: string;
  category: string;
  subcategories: string[];
  rating: number;
  favorite: boolean;
  mode: 'dark' | 'light' | 'unknown';
  tags: string[];
  vibe: string;
  libraries: string[];
  heroPattern: string;
  displayFont: string | null;
  bodyFont: string | null;
  bgHex: string | null;
  accentHex: string | null;
  hasWebgl: boolean;
  hasGsap: boolean;
  hasLenis: boolean;
  sectionCount: number;
  customShaderCount: number;
  desktopThumb?: string;
}

export function sanitizeSlug(raw: string): string {
  return path.basename(raw).toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 96);
}

export function slugifyUrl(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.replace(/^www\./, '');
    const p = u.pathname.replace(/\/+$/, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
    return sanitizeSlug(p ? `${host}--${p}` : host);
  } catch {
    return sanitizeSlug(urlStr) || `site-${Date.now()}`;
  }
}

function inferMode(bgHex: string | null): 'dark' | 'light' | 'unknown' {
  if (!bgHex) return 'unknown';
  return hexToOklch(bgHex).l < 0.45 ? 'dark' : 'light';
}

function inferHeroPattern(entry: Partial<VaultEntry>): string {
  const sec0 = entry.layout?.sections?.[0];
  const hasCanvas = (entry.stack?.canvasCount ?? 0) > 0 || (entry.webgl?.contextsCount ?? 0) > 0;
  const hasVideo = (entry.stack?.videoCount ?? 0) > 0;
  const h1 = entry.typography?.scale?.find((s) => s.tag === 'h1');
  const h1Size = h1 ? parseFloat(h1.fontSize) || 0 : 0;

  if (hasCanvas && h1Size >= 54) return 'webgl-kinetic-display';
  if (hasCanvas) return 'webgl-interactive-hero';
  if (hasVideo) return 'full-bleed-video-hero';
  if (h1Size >= 64) return 'oversized-editorial-type';
  if (sec0 && sec0.display === 'grid') return 'split-grid-showcase';
  return 'structured-product-hero';
}

function inferCategory(entry: VaultEntry): { category: string; subcategories: string[] } {
  const hay = `${entry.slug} ${entry.title} ${entry.description} ${entry.vibe} ${entry.tags.join(' ')}`;
  return inferCategoryFromText(hay);
}

function deriveTagsAndStrengths(entry: VaultEntry): { tags: string[]; strengths: string[] } {
  const tags = new Set<string>(entry.tags);
  const strengths = new Set<string>(entry.strengths);

  if (entry.mode !== 'unknown') tags.add(entry.mode);
  if (entry.webgl.contextsCount > 0) {
    tags.add('webgl');
    strengths.add(`${entry.webgl.enginesDetected[0] || 'WebGL'} 3D scene (${entry.webgl.customShaderCount} custom shaders)`);
  }
  if (entry.webgl.customShaderCount > 0) tags.add('custom-shaders');
  if (entry.motion.gsapPlugins.length > 0 || entry.motion.gsapCallsCount > 0 || entry.stack.libraries.includes('GSAP')) {
    tags.add('gsap');
    strengths.add(`GSAP choreography (${entry.motion.gsapPlugins.join(', ') || 'tweens'})`);
  }
  if (entry.motion.lenisDetected) {
    tags.add('lenis-smooth-scroll');
    strengths.add('Lenis smooth-scroll inertia');
  }
  if (entry.motion.pinSpacerCount > 0 || entry.motion.scrollTriggerConfigs.length > 0) {
    tags.add('scroll-choreography');
  }
  if (entry.design.gradients.length > 0) {
    tags.add('gradients');
    strengths.add(`${entry.design.gradients.length} layered CSS gradient(s)`);
  }
  if (entry.motion.interactions.length > 0) {
    tags.add('micro-interactions');
    strengths.add(`${entry.motion.interactions.length} measured hover/transition states`);
  }
  if (entry.webgl.postProcessingPasses.length > 0) {
    tags.add('post-processing');
    strengths.add(`Post-processing: ${entry.webgl.postProcessingPasses.join(', ')}`);
  }
  for (const lib of entry.stack.libraries) {
    tags.add(lib.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  }
  if (entry.layout.heroPattern) tags.add(entry.layout.heroPattern);

  return { tags: Array.from(tags).sort(), strengths: Array.from(strengths) };
}

function toIndexItem(entry: VaultEntry): VaultIndexItem {
  const accentCandidate = entry.design.colors.find((c) => hexToOklch(c.hex).c >= 0.06)?.hex || null;
  return {
    slug: entry.slug,
    url: entry.url,
    hostname: entry.hostname,
    title: entry.title,
    updatedAt: entry.updatedAt,
    category: normalizeCategory(entry.category) || 'general',
    subcategories: Array.from(
      new Set(
        (entry.subcategories || [])
          .map((c) => normalizeCategory(c))
          .filter((c): c is string => Boolean(c) && c !== normalizeCategory(entry.category))
      )
    ),
    rating: entry.rating ?? 3,
    favorite: Boolean(entry.favorite),
    mode: entry.mode,
    tags: entry.tags,
    vibe: entry.vibe,
    libraries: entry.stack.libraries,
    heroPattern: entry.layout.heroPattern,
    displayFont: entry.typography.displayFont,
    bodyFont: entry.typography.bodyFont,
    bgHex: entry.design.pageBackground,
    accentHex: accentCandidate,
    hasWebgl: entry.webgl.contextsCount > 0,
    hasGsap: entry.tags.includes('gsap'),
    hasLenis: entry.motion.lenisDetected,
    sectionCount: entry.layout.sectionCount,
    customShaderCount: entry.webgl.customShaderCount,
    ...(entry.thumbnails?.desktop ? { desktopThumb: entry.thumbnails.desktop } : {}),
  };
}

async function readIndex(): Promise<VaultIndexItem[]> {
  try {
    const raw = await fs.readFile(VAULT_INDEX_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeIndex(items: VaultIndexItem[]): Promise<void> {
  await fs.mkdir(VAULT_ENTRIES_DIR, { recursive: true });
  await fs.writeFile(VAULT_INDEX_PATH, JSON.stringify(items, null, 2), 'utf8');
}

export async function loadVaultEntry(slug: string): Promise<VaultEntry | null> {
  const safe = sanitizeSlug(slug);
  try {
    const raw = await fs.readFile(path.join(VAULT_ENTRIES_DIR, `${safe}.json`), 'utf8');
    return JSON.parse(raw) as VaultEntry;
  } catch {
    return null;
  }
}

async function persistThumbnails(slug: string, captureOutDir?: string): Promise<{ desktop?: string; mobile?: string }> {
  if (!captureOutDir) return {};
  await fs.mkdir(VAULT_THUMBS_DIR, { recursive: true });
  const thumbs: { desktop?: string; mobile?: string } = {};
  const candidates: Array<[keyof typeof thumbs, string[]]> = [
    ['desktop', ['screenshots/desktop.png', 'screenshots/responsive-1440x900.png']],
    ['mobile', ['screenshots/responsive-390x844.png']],
  ];
  for (const [key, rels] of candidates) {
    for (const rel of rels) {
      const src = path.join(captureOutDir, rel);
      try {
        await fs.access(src);
        const dest = path.join(VAULT_THUMBS_DIR, `${slug}-${key}.png`);
        await fs.copyFile(src, dest);
        thumbs[key] = dest;
        break;
      } catch {}
    }
  }
  return thumbs;
}

export async function recordCaptureToVault(
  capture: Omit<FullCaptureResult, 'briefMarkdown'> & { jobId?: string; gltfPath?: string },
  extras?: {
    bundleForensics?: BundleForensicsReport;
    deepWebgl?: DeepWebGLResult;
    rafTracks?: unknown[];
    tags?: string[];
    vibe?: string;
    category?: string;
    subcategories?: string[];
    rating?: number;
    favorite?: boolean;
    notes?: string[];
    slugOverride?: string;
    sourceUrlOverride?: string;
  }
): Promise<{ slug: string; entryPath: string; indexPath: string; totalVaultEntries: number; thumbnails: { desktop?: string; mobile?: string } }> {
  await fs.mkdir(VAULT_ENTRIES_DIR, { recursive: true });
  const effectiveUrl = extras?.sourceUrlOverride || capture.url;
  const slug = extras?.slugOverride ? sanitizeSlug(extras.slugOverride) : slugifyUrl(effectiveUrl);
  const existing = await loadVaultEntry(slug);
  const now = new Date().toISOString();

  const ds = capture.designSystem;
  const anim = capture.animations;
  const bf = extras?.bundleForensics;
  const dw = extras?.deepWebgl;
  const wg = capture.webgl;

  const fallbackBg =
    ds?.colors?.find((c) => c.roles.includes('background') && !c.roles.includes('text'))?.hex ||
    ds?.colors?.find((c) => c.roles.includes('background'))?.hex ||
    null;
  const pageBackground = ds?.pageBackground ?? existing?.design.pageBackground ?? fallbackBg;
  const pageText = ds?.pageText ?? existing?.design.pageText ?? null;
  const mode = pageBackground ? inferMode(pageBackground) : existing?.mode || 'unknown';

  const displayScale = ds?.fonts.scale.find((s) => s.tag === 'h1' || s.tag === 'h2');
  const bodyScale = ds?.fonts.scale.find((s) => s.tag === 'p');
  const monoFontMatch = ds?.fonts.loaded.find((f) => /mono|code|jetbrains|ibm plex mono|fira/i.test(f.family));

  const newThumbs = await persistThumbnails(slug, capture.outDir);
  const thumbnails = {
    ...(existing?.thumbnails || {}),
    ...newThumbs,
  };

  const merged: VaultEntry = {
    slug,
    url: effectiveUrl,
    hostname: (() => {
      try { return new URL(effectiveUrl).hostname; } catch { return slug; }
    })(),
    title: capture.title || existing?.title || '',
    description: capture.profile.description || existing?.description || '',
    capturedAt: existing?.capturedAt || now,
    updatedAt: now,
    captureDirs: Array.from(new Set([...(existing?.captureDirs || []), ...(capture.outDir ? [capture.outDir] : [])])).slice(-5),
    thumbnails,
    category: normalizeCategory(extras?.category) || normalizeCategory(existing?.category) || 'general',
    subcategories: extras?.subcategories
      ? Array.from(new Set(extras.subcategories.map((c) => normalizeCategory(c)).filter((c): c is string => Boolean(c))))
      : existing?.subcategories || [],
    rating: extras?.rating ?? existing?.rating ?? 3,
    favorite: extras?.favorite ?? existing?.favorite ?? false,
    mode,
    tags: Array.from(new Set([...(existing?.tags || []), ...(extras?.tags || [])])),
    vibe: extras?.vibe || existing?.vibe || '',
    strengths: existing?.strengths || [],
    notes: Array.from(new Set([...(existing?.notes || []), ...(extras?.notes || [])])),
    stack: {
      libraries: Array.from(new Set([...(existing?.stack.libraries || []), ...(capture.profile.libraries || [])])),
      frameworkPayloads: Array.from(
        new Set([...(existing?.stack.frameworkPayloads || []), ...(capture.profile.frameworkPayloads || [])])
      ),
      scrollHeight: capture.profile.scrollHeight || existing?.stack.scrollHeight || 0,
      wordCount: capture.profile.wordCount || existing?.stack.wordCount || 0,
      canvasCount: Math.max(capture.profile.canvasCount || 0, existing?.stack.canvasCount || 0),
      svgCount: Math.max(capture.profile.svgCount || 0, existing?.stack.svgCount || 0),
      videoCount: Math.max(capture.profile.videoCount || 0, existing?.stack.videoCount || 0),
    },
    design: {
      pageBackground,
      pageText,
      cssVariables: ds ? Object.fromEntries(Object.entries(ds.cssVariables).slice(0, 80)) : existing?.design.cssVariables || {},
      colors: ds
        ? ds.colors.slice(0, 20).map((c) => ({
            hex: c.hex,
            oklch: hexToOklch(c.hex).css,
            roles: c.roles,
            count: c.count,
          }))
        : existing?.design.colors || [],
      gradients: ds?.gradients?.length ? ds.gradients : existing?.design.gradients || [],
      radii: ds?.radii?.length ? ds.radii : existing?.design.radii || [],
      shadows: ds?.shadows?.length ? ds.shadows : existing?.design.shadows || [],
      spacingScale: ds?.spacingScale?.length ? ds.spacingScale : existing?.design.spacingScale || [],
      breakpointsDetected: ds?.breakpointsDetected?.length ? ds.breakpointsDetected : existing?.design.breakpointsDetected || [],
      easingsAndDurations: ds?.easingsAndDurations?.easings.length
        ? ds.easingsAndDurations
        : existing?.design.easingsAndDurations || { easings: [], durations: [] },
    },
    typography: {
      displayFont: displayScale ? displayScale.fontFamily.split(',')[0].replace(/["']/g, '').trim() : existing?.typography.displayFont || null,
      bodyFont: bodyScale ? bodyScale.fontFamily.split(',')[0].replace(/["']/g, '').trim() : existing?.typography.bodyFont || null,
      monoFont: monoFontMatch ? monoFontMatch.family : existing?.typography.monoFont || null,
      loadedFontsCount: ds?.fonts.loaded.length ?? existing?.typography.loadedFontsCount ?? 0,
      licensedHostWarnings: ds?.fonts.licensedHostWarnings?.length
        ? ds.fonts.licensedHostWarnings
        : existing?.typography.licensedHostWarnings || [],
      scale: ds?.fonts.scale?.length
        ? ds.fonts.scale.slice(0, 16).map((s) => ({
            tag: s.tag,
            fontFamily: s.fontFamily,
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            lineHeight: s.lineHeight,
            letterSpacing: s.letterSpacing,
            sample: s.sample,
          }))
        : existing?.typography.scale || [],
    },
    layout: {
      heroPattern: 'structured-product-hero',
      sectionCount: ds?.layoutSections?.length ?? existing?.layout.sectionCount ?? 0,
      sections: ds?.layoutSections?.length
        ? ds.layoutSections.slice(0, 20).map((sec) => ({
            index: sec.index,
            tag: sec.tag,
            id: sec.id,
            rect: sec.rect,
            display: sec.display,
            position: sec.position,
            heading: sec.heading,
          }))
        : existing?.layout.sections || [],
      headings: capture.dom?.headings?.length
        ? capture.dom.headings.slice(0, 20).map((h) => ({ level: h.level, text: h.text }))
        : existing?.layout.headings || [],
      landmarks: capture.dom?.landmarks?.length
        ? capture.dom.landmarks.slice(0, 15).map((l) => ({ tag: l.tag, role: l.role, ariaLabel: l.ariaLabel }))
        : existing?.layout.landmarks || [],
      inlineSvgCount: capture.dom?.inlineSvgs?.length ?? existing?.layout.inlineSvgCount ?? 0,
    },
    motion: {
      lenisDetected: anim?.lenis.detected ?? existing?.motion.lenisDetected ?? false,
      lenisOptions: anim?.lenis.options ?? existing?.motion.lenisOptions ?? null,
      pinSpacerCount: anim?.pinSpacerCount ?? existing?.motion.pinSpacerCount ?? 0,
      gsapPlugins: bf?.gsapPluginsDetected?.length ? bf.gsapPluginsDetected : existing?.motion.gsapPlugins || [],
      gsapEasings: bf?.gsapEasings?.length ? bf.gsapEasings : existing?.motion.gsapEasings || [],
      gsapDurations: bf?.gsapDurations?.length ? bf.gsapDurations : existing?.motion.gsapDurations || [],
      scrollTriggerConfigs: bf?.scrollTriggerConfigs?.length
        ? bf.scrollTriggerConfigs.slice(0, 12)
        : existing?.motion.scrollTriggerConfigs || [],
      gsapCallsCount: anim?.gsapCalls.length ?? existing?.motion.gsapCallsCount ?? 0,
      keyframes: anim?.keyframes?.length ? anim.keyframes.slice(0, 16) : existing?.motion.keyframes || [],
      scrollMotionHighlights: anim?.scrollMotionDiffs?.length
        ? anim.scrollMotionDiffs
            .filter((d) => d.changedCount > 0)
            .slice(0, 8)
            .map((d) => ({
              scrollPct: d.scrollPct,
              changedCount: d.changedCount,
              samples: d.samples.slice(0, 4),
            }))
        : existing?.motion.scrollMotionHighlights || [],
      scrollCouplingCurves: capture.animations?.scrollCouplingCurves?.length
        ? capture.animations.scrollCouplingCurves.slice(0, 40).map((c) => ({
            selector: c.selector,
            tag: c.tag,
            classification: c.classification,
            velocityRatio: c.velocityRatio,
            plateauSteps: c.plateauSteps,
            ancestorOverflowHidden: c.ancestorOverflowHidden,
            hasStickyAncestor: c.hasStickyAncestor,
            scrollSpanPct: c.scrollSpanPct,
          }))
        : existing?.motion.scrollCouplingCurves || [],
      rafSampleCount: extras?.rafTracks?.length ?? existing?.motion.rafSampleCount ?? 0,
      interactions: capture.interactionStates?.length
        ? capture.interactionStates.slice(0, 12)
        : existing?.motion.interactions || [],
    },
    webgl: {
      enginesDetected: dw?.enginesDetected?.length ? dw.enginesDetected : existing?.webgl.enginesDetected || [],
      contextsCount: wg?.contexts?.length ?? existing?.webgl.contextsCount ?? 0,
      totalDrawCalls: wg ? wg.contexts.reduce((s, c) => s + c.drawCalls, 0) : existing?.webgl.totalDrawCalls ?? 0,
      customShaderCount: wg ? wg.shaders.filter((s) => s.isCustomShader).length : existing?.webgl.customShaderCount ?? 0,
      activeShaderCount: wg ? wg.shaders.filter((s) => s.usedInActiveProgram).length : existing?.webgl.activeShaderCount ?? 0,
      postProcessingPasses: bf?.postProcessingPasses?.length ? bf.postProcessingPasses : existing?.webgl.postProcessingPasses || [],
      threeMaterials: bf?.threeMaterialsDetected?.length ? bf.threeMaterialsDetected : existing?.webgl.threeMaterials || [],
      shaderUniformNames: bf?.shaderUniformNames?.length ? bf.shaderUniformNames : existing?.webgl.shaderUniformNames || [],
      sampleUniforms: wg?.uniforms?.length
        ? wg.uniforms.slice(0, 20).map((u) => ({ name: u.name, setter: u.setter, sampleValue: u.sampleValue }))
        : existing?.webgl.sampleUniforms || [],
      sceneSummary: wg?.sceneGraphs?.length
        ? wg.sceneGraphs.map((sg) => ({
            canvasSize: sg.canvasSize,
            totalMeshes: sg.totalMeshes,
            totalTriangles: sg.totalTriangles,
            lightsCount: sg.lights.length,
            camera: sg.camera,
          }))
        : existing?.webgl.sceneSummary || [],
      gpuStats: dw?.gpuStats || existing?.webgl.gpuStats,
      gltfPath: capture.gltfPath || dw?.gltfPath || existing?.webgl.gltfPath,
    },
  };

  merged.layout.heroPattern = inferHeroPattern(merged);
  if (!extras?.category && (!existing?.category || existing.category === 'general')) {
    const inferred = inferCategory(merged);
    merged.category = inferred.category;
    if (!merged.subcategories?.length) merged.subcategories = inferred.subcategories;
  }
  const derived = deriveTagsAndStrengths(merged);
  merged.tags = derived.tags;
  merged.strengths = derived.strengths;

  const entryPath = path.join(VAULT_ENTRIES_DIR, `${slug}.json`);
  await fs.writeFile(entryPath, JSON.stringify(merged, null, 2), 'utf8');

  const index = await readIndex();
  const nextIndex = [toIndexItem(merged), ...index.filter((x) => x.slug !== slug)];
  await writeIndex(nextIndex);

  return { slug, entryPath, indexPath: VAULT_INDEX_PATH, totalVaultEntries: nextIndex.length, thumbnails };
}

export async function updateVaultMetadata(params: {
  slug: string;
  tags?: string[];
  remove_tags?: string[];
  vibe?: string;
  category?: string;
  subcategories?: string[];
  rating?: number;
  favorite?: boolean;
  notes?: string[];
}) {
  const safe = sanitizeSlug(params.slug);
  const entry = await loadVaultEntry(safe);
  if (!entry) throw new Error(`Vault entry '${params.slug}' not found.`);

  const removeSet = new Set((params.remove_tags || []).map((t) => t.toLowerCase()));
  const nextTags = new Set(entry.tags.filter((t) => !removeSet.has(t.toLowerCase())));
  for (const t of params.tags || []) nextTags.add(t.toLowerCase().trim());

  entry.tags = Array.from(nextTags).filter(Boolean).sort();
  if (params.vibe !== undefined) entry.vibe = params.vibe;
  if (params.category !== undefined) entry.category = normalizeCategory(params.category) || 'general';
  if (params.subcategories !== undefined) {
    entry.subcategories = Array.from(
      new Set(
        params.subcategories
          .map((c) => normalizeCategory(c))
          .filter((c): c is string => Boolean(c) && c !== entry.category)
      )
    );
  }
  if (params.rating !== undefined) entry.rating = Math.max(1, Math.min(5, Math.round(params.rating)));
  if (params.favorite !== undefined) entry.favorite = params.favorite;
  if (params.notes?.length) entry.notes = Array.from(new Set([...entry.notes, ...params.notes]));
  entry.updatedAt = new Date().toISOString();

  const entryPath = path.join(VAULT_ENTRIES_DIR, `${safe}.json`);
  await fs.writeFile(entryPath, JSON.stringify(entry, null, 2), 'utf8');

  const index = await readIndex();
  const nextIndex = [toIndexItem(entry), ...index.filter((x) => x.slug !== safe)];
  await writeIndex(nextIndex);

  return { updated: true, slug: safe, item: toIndexItem(entry) };
}

export async function rebuildVaultIndex(): Promise<{
  totalEntries: number;
  skippedFiles: Array<{ file: string; error: string }>;
  indexPath: string;
}> {
  await fs.mkdir(VAULT_ENTRIES_DIR, { recursive: true });
  const files = (await fs.readdir(VAULT_ENTRIES_DIR)).filter((f) => f.endsWith('.json')).sort();
  const items: VaultIndexItem[] = [];
  const skippedFiles: Array<{ file: string; error: string }> = [];

  for (const file of files) {
    const full = path.join(VAULT_ENTRIES_DIR, file);
    try {
      const raw = await fs.readFile(full, 'utf8');
      const entry = JSON.parse(raw) as VaultEntry;
      if (!entry || !entry.slug || !entry.url) {
        skippedFiles.push({ file, error: 'Missing required slug or url field' });
        continue;
      }
      items.push(toIndexItem(entry));
    } catch (err) {
      skippedFiles.push({ file, error: err instanceof Error ? err.message : String(err) });
    }
  }

  items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  await writeIndex(items);
  return { totalEntries: items.length, skippedFiles, indexPath: VAULT_INDEX_PATH };
}

export async function deleteVaultEntry(slug: string) {
  const safe = sanitizeSlug(slug);
  const entryPath = path.join(VAULT_ENTRIES_DIR, `${safe}.json`);
  await fs.rm(entryPath, { force: true });
  await fs.rm(path.join(VAULT_THUMBS_DIR, `${safe}-desktop.png`), { force: true });
  await fs.rm(path.join(VAULT_THUMBS_DIR, `${safe}-mobile.png`), { force: true });
  const index = await readIndex();
  const next = index.filter((x) => x.slug !== safe);
  await writeIndex(next);
  return { deleted: index.length !== next.length, slug: safe, remaining: next.length };
}

async function readPreferences(): Promise<VaultPreference[]> {
  try {
    const raw = await fs.readFile(VAULT_PREFERENCES_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VaultPreference[]) : [];
  } catch {
    return [];
  }
}

async function writePreferences(prefs: VaultPreference[]): Promise<void> {
  await fs.mkdir(VAULT_ROOT, { recursive: true });
  await fs.writeFile(VAULT_PREFERENCES_PATH, JSON.stringify(prefs, null, 2), 'utf8');
}

export async function saveVaultPreference(params: {
  id?: string;
  rule: string;
  categories: string[];
  area?: PreferenceArea;
  whenToApply: string;
  avoidWhen?: string;
  sourceExample?: string;
  confidence?: 'confirmed' | 'observed';
}) {
  const prefs = await readPreferences();
  const normalizedCats = Array.from(
    new Set(
      (params.categories || [])
        .map((c) => (c.trim().toLowerCase() === 'global' ? 'global' : normalizeCategory(c)))
        .filter((c): c is string => Boolean(c))
    )
  );
  if (normalizedCats.length === 0) {
    throw new Error('Preference requires at least one native category (e.g. ["web3", "devtools"]) or ["global"].');
  }

  const derivedId =
    (params.id || params.rule)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || `pref-${Date.now()}`;

  const now = new Date().toISOString();
  const existing = prefs.find((p) => p.id === derivedId);
  const next: VaultPreference = {
    id: derivedId,
    rule: params.rule.trim(),
    categories: normalizedCats,
    area: params.area || existing?.area || 'general',
    whenToApply: params.whenToApply.trim(),
    avoidWhen: params.avoidWhen?.trim() || existing?.avoidWhen,
    sourceExample: params.sourceExample?.trim() || existing?.sourceExample,
    confidence: params.confidence || existing?.confidence || 'confirmed',
    timesApplied: existing?.timesApplied ?? 0,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  const updated = [next, ...prefs.filter((p) => p.id !== derivedId)];
  await writePreferences(updated);
  return {
    saved: true,
    updatedExisting: Boolean(existing),
    preference: next,
    totalPreferences: updated.length,
    preferencesPath: VAULT_PREFERENCES_PATH,
  };
}

export async function listVaultPreferences(params?: {
  category?: string;
  area?: PreferenceArea;
  includeGlobal?: boolean;
}) {
  const prefs = await readPreferences();
  const reqCat = params?.category ? normalizeCategory(params.category) : undefined;
  const includeGlobal = params?.includeGlobal ?? true;

  const filtered = prefs.filter((p) => {
    if (params?.area && p.area !== params.area) return false;
    if (reqCat) {
      const hasCat = p.categories.includes(reqCat);
      const hasGlobal = includeGlobal && p.categories.includes('global');
      if (!hasCat && !hasGlobal) return false;
    }
    return true;
  });

  return {
    totalPreferences: prefs.length,
    matchedCount: filtered.length,
    categoryFilter: reqCat || 'all',
    applyPolicy:
      'Apply selectively ONLY when `whenToApply` matches the current build and `avoidWhen` does not trigger — never spam every preference onto every build.',
    preferences: filtered,
  };
}

export async function deleteVaultPreference(id: string) {
  const prefs = await readPreferences();
  const next = prefs.filter((p) => p.id !== id);
  await writePreferences(next);
  return { deleted: prefs.length !== next.length, id, remaining: next.length };
}

export async function listVaultCategories() {
  const index = await readIndex();
  const categories = VAULT_CATEGORIES.map((def) => {
    const primary = index.filter((x) => normalizeCategory(x.category) === def.id);
    const secondary = index.filter(
      (x) => normalizeCategory(x.category) !== def.id && (x.subcategories || []).map((s) => normalizeCategory(s)).includes(def.id)
    );
    return {
      id: def.id,
      label: def.label,
      aliases: def.aliases,
      nativeDesignCue: def.nativeDesignCue,
      primaryCount: primary.length,
      secondaryCount: secondary.length,
      totalMatches: primary.length + secondary.length,
      slugs: [...primary.map((x) => x.slug), ...secondary.map((x) => x.slug)],
    };
  });
  return {
    totalVaultSites: index.length,
    populatedCategories: categories.filter((c) => c.totalMatches > 0).length,
    emptyCategories: categories.filter((c) => c.totalMatches === 0).map((c) => c.id),
    categories,
  };
}

export async function getVaultStats() {
  const [index, prefs] = await Promise.all([readIndex(), readPreferences()]);
  const countMap = (arr: string[]) => {
    const m = new Map<string, number>();
    for (const v of arr) if (v) m.set(v, (m.get(v) || 0) + 1);
    return Array.from(m.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([value, count]) => ({ value, count }));
  };

  return {
    vaultRoot: VAULT_ROOT,
    totalSites: index.length,
    totalPreferences: prefs.length,
    favoritesCount: index.filter((x) => x.favorite).length,
    modes: {
      dark: index.filter((x) => x.mode === 'dark').length,
      light: index.filter((x) => x.mode === 'light').length,
      unknown: index.filter((x) => x.mode === 'unknown').length,
    },
    capabilities: {
      withWebgl: index.filter((x) => x.hasWebgl).length,
      withGsap: index.filter((x) => x.hasGsap).length,
      withLenis: index.filter((x) => x.hasLenis).length,
    },
    categories: countMap(index.map((x) => x.category)),
    topHeroPatterns: countMap(index.map((x) => x.heroPattern)),
    topDisplayFonts: countMap(index.map((x) => x.displayFont || '')),
    topTags: countMap(index.flatMap((x) => x.tags)),
  };
}

export async function ingestCaptureDirToVault(params: {
  captureDir: string;
  slugOverride?: string;
  tags?: string[];
  vibe?: string;
  category?: string;
  subcategories?: string[];
  rating?: number;
  favorite?: boolean;
  notes?: string[];
}) {
  const capRaw = await fs.readFile(path.join(params.captureDir, 'capture.json'), 'utf8');
  const cap = JSON.parse(capRaw) as Omit<FullCaptureResult, 'briefMarkdown'>;
  let bundleForensics: BundleForensicsReport | undefined;
  let rafTracks: unknown[] | undefined;
  try {
    bundleForensics = JSON.parse(
      await fs.readFile(path.join(params.captureDir, 'analysis', 'bundle-forensics.json'), 'utf8')
    ) as BundleForensicsReport;
  } catch {}
  try {
    rafTracks = JSON.parse(
      await fs.readFile(path.join(params.captureDir, 'analysis', 'raf-timing.json'), 'utf8')
    ) as unknown[];
  } catch {}

  return recordCaptureToVault(cap, {
    bundleForensics,
    rafTracks,
    slugOverride: params.slugOverride,
    tags: params.tags,
    vibe: params.vibe,
    category: params.category,
    subcategories: params.subcategories,
    rating: params.rating,
    favorite: params.favorite,
    notes: params.notes,
  });
}

export async function searchVault(params: {
  query?: string;
  tags?: string[];
  category?: string;
  stack?: string;
  mode?: 'dark' | 'light';
  has_webgl?: boolean;
  has_gsap?: boolean;
  min_rating?: number;
  favorites_only?: boolean;
  detail?: 'summary' | 'full';
  limit?: number;
}) {
  const index = await readIndex();
  const qWords = (params.query || '')
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 1);
  const reqTags = (params.tags || []).map((t) => t.toLowerCase());
  const reqStack = (params.stack || '').toLowerCase();
  const reqCat = normalizeCategory(params.category) || '';

  const filtered = index.filter((item) => {
    if (params.mode && item.mode !== params.mode) return false;
    if (params.has_webgl !== undefined && item.hasWebgl !== params.has_webgl) return false;
    if (params.has_gsap !== undefined && item.hasGsap !== params.has_gsap) return false;
    if (params.favorites_only && !item.favorite) return false;
    if (params.min_rating && (item.rating ?? 3) < params.min_rating) return false;
    if (reqCat) {
      const itemPrimary = normalizeCategory(item.category) || '';
      const itemSubs = (item.subcategories || []).map((s) => normalizeCategory(s));
      if (itemPrimary !== reqCat && !itemSubs.includes(reqCat)) return false;
    }
    if (reqStack && !item.libraries.some((l) => l.toLowerCase().includes(reqStack))) return false;
    if (reqTags.length > 0 && !reqTags.every((t) => item.tags.some((it) => it.toLowerCase().includes(t)))) return false;
    return true;
  });

  const scored = filtered
    .map((item) => {
      const hay = `${item.slug} ${item.title} ${item.category} ${item.vibe} ${item.tags.join(' ')} ${item.libraries.join(' ')} ${item.heroPattern}`.toLowerCase();
      let textScore = 0;
      for (const w of qWords) {
        if (item.tags.some((t) => t.includes(w))) textScore += 4;
        else if (hay.includes(w)) textScore += 2;
      }
      const rankBoost = (item.favorite ? 2 : 0) + ((item.rating ?? 3) - 3) * 0.5;
      return { item, textScore, score: textScore + rankBoost };
    })
    .filter((x) => (qWords.length > 0 ? x.textScore > 0 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, params.limit ?? 12);

  if (params.detail === 'full') {
    const entries = await Promise.all(scored.map((s) => loadVaultEntry(s.item.slug)));
    return {
      totalVaultSites: index.length,
      matchedCount: scored.length,
      results: entries.filter(Boolean),
    };
  }

  return {
    totalVaultSites: index.length,
    matchedCount: scored.length,
    results: scored.map((s) => s.item),
  };
}

export async function queryVaultPatterns(params: {
  category:
    | 'heroes'
    | 'typography'
    | 'colors'
    | 'gradients'
    | 'spacing'
    | 'gsap-motion'
    | 'webgl-shaders'
    | 'micro-interactions'
    | 'stacks';
  mode?: 'dark' | 'light';
  site_category?: string;
  limit?: number;
}) {
  const index = await readIndex();
  const reqSiteCat = normalizeCategory(params.site_category);
  const filtered = index
    .filter((x) => (params.mode ? x.mode === params.mode : true))
    .filter((x) => {
      if (!reqSiteCat) return true;
      const p = normalizeCategory(x.category);
      const subs = (x.subcategories || []).map((s) => normalizeCategory(s));
      return p === reqSiteCat || subs.includes(reqSiteCat);
    })
    .sort((a, b) => (Number(b.favorite) - Number(a.favorite)) || ((b.rating ?? 3) - (a.rating ?? 3)));
  // Scales cleanly to 500+ memorized sites
  const entries = (await Promise.all(filtered.slice(0, 500).map((x) => loadVaultEntry(x.slug)))).filter(
    (e): e is VaultEntry => Boolean(e)
  );
  const limit = params.limit ?? 25;

  if (params.category === 'heroes') {
    return {
      category: params.category,
      patterns: entries.slice(0, limit).map((e) => ({
        slug: e.slug,
        url: e.url,
        mode: e.mode,
        heroPattern: e.layout.heroPattern,
        h1: e.typography.scale.find((s) => s.tag === 'h1') || null,
        firstSection: e.layout.sections[0] || null,
        sectionCount: e.layout.sectionCount,
        thumb: e.thumbnails?.desktop || null,
      })),
    };
  }
  if (params.category === 'typography') {
    return {
      category: params.category,
      patterns: entries.slice(0, limit).map((e) => ({
        slug: e.slug,
        displayFont: e.typography.displayFont,
        bodyFont: e.typography.bodyFont,
        monoFont: e.typography.monoFont,
        licensedWarnings: e.typography.licensedHostWarnings,
        scale: e.typography.scale.slice(0, 6),
      })),
    };
  }
  if (params.category === 'colors') {
    return {
      category: params.category,
      patterns: entries.slice(0, limit).map((e) => ({
        slug: e.slug,
        mode: e.mode,
        pageBackground: e.design.pageBackground,
        pageText: e.design.pageText,
        topColors: e.design.colors.slice(0, 8),
      })),
    };
  }
  if (params.category === 'gradients') {
    return {
      category: params.category,
      patterns: entries
        .filter((e) => e.design.gradients.length > 0)
        .slice(0, limit)
        .map((e) => ({ slug: e.slug, mode: e.mode, gradients: e.design.gradients.slice(0, 6) })),
    };
  }
  if (params.category === 'spacing') {
    return {
      category: params.category,
      patterns: entries.slice(0, limit).map((e) => ({
        slug: e.slug,
        spacingScale: e.design.spacingScale.slice(0, 10),
        radii: e.design.radii.slice(0, 6),
        breakpoints: e.design.breakpointsDetected,
      })),
    };
  }
  if (params.category === 'gsap-motion') {
    return {
      category: params.category,
      patterns: entries
        .filter((e) => e.motion.gsapPlugins.length > 0 || e.motion.lenisDetected || e.motion.keyframes.length > 0)
        .slice(0, limit)
        .map((e) => ({
          slug: e.slug,
          lenis: e.motion.lenisDetected ? e.motion.lenisOptions || true : false,
          gsapPlugins: e.motion.gsapPlugins,
          easings: e.motion.gsapEasings.slice(0, 8),
          durationsSec: e.motion.gsapDurations.slice(0, 8),
          scrollTriggerConfigs: e.motion.scrollTriggerConfigs.slice(0, 6),
          cssEasings: e.design.easingsAndDurations.easings.slice(0, 4),
        })),
    };
  }
  if (params.category === 'webgl-shaders') {
    return {
      category: params.category,
      patterns: entries
        .filter((e) => e.webgl.contextsCount > 0)
        .slice(0, limit)
        .map((e) => ({
          slug: e.slug,
          engines: e.webgl.enginesDetected,
          customShaders: e.webgl.customShaderCount,
          postProcessing: e.webgl.postProcessingPasses,
          materials: e.webgl.threeMaterials,
          uniformNames: e.webgl.shaderUniformNames.slice(0, 15),
          sceneSummary: e.webgl.sceneSummary,
        })),
    };
  }
  if (params.category === 'micro-interactions') {
    return {
      category: params.category,
      patterns: entries
        .filter((e) => e.motion.interactions.length > 0)
        .slice(0, limit)
        .map((e) => ({ slug: e.slug, interactions: e.motion.interactions.slice(0, 8) })),
    };
  }
  return {
    category: 'stacks',
    patterns: entries.slice(0, limit).map((e) => ({
      slug: e.slug,
      libraries: e.stack.libraries,
      frameworks: e.stack.frameworkPayloads,
      scrollHeight: e.stack.scrollHeight,
      canvases: e.stack.canvasCount,
      svgs: e.stack.svgCount,
    })),
  };
}

export async function compareVaultEntries(slugs: string[]) {
  const entries = (await Promise.all(slugs.slice(0, 5).map((s) => loadVaultEntry(s)))).filter(
    (e): e is VaultEntry => Boolean(e)
  );
  if (entries.length < 2) {
    throw new Error('Provide at least 2 valid Vault slugs to compare.');
  }
  return {
    comparedCount: entries.length,
    comparison: entries.map((e) => {
      const h1 = e.typography.scale.find((s) => s.tag === 'h1');
      const p = e.typography.scale.find((s) => s.tag === 'p');
      const contrast =
        e.design.pageBackground && e.design.pageText
          ? wcagContrast(e.design.pageText, e.design.pageBackground)
          : null;
      return {
        slug: e.slug,
        url: e.url,
        category: e.category,
        rating: e.rating,
        mode: e.mode,
        heroPattern: e.layout.heroPattern,
        palette: {
          bg: e.design.pageBackground,
          text: e.design.pageText,
          contrastRatio: contrast,
          accent: e.design.colors.find((c) => hexToOklch(c.hex).c >= 0.06)?.hex || null,
          gradientsCount: e.design.gradients.length,
        },
        typography: {
          display: e.typography.displayFont,
          body: e.typography.bodyFont,
          h1Size: h1?.fontSize || null,
          bodySize: p?.fontSize || null,
        },
        layout: {
          sections: e.layout.sectionCount,
          scrollHeight: e.stack.scrollHeight,
          breakpoints: e.design.breakpointsDetected,
        },
        motion: {
          lenis: e.motion.lenisDetected,
          gsapPlugins: e.motion.gsapPlugins,
          interactionsCount: e.motion.interactions.length,
        },
        webgl: {
          engines: e.webgl.enginesDetected,
          customShaders: e.webgl.customShaderCount,
          postProcessing: e.webgl.postProcessingPasses,
        },
      };
    }),
  };
}

export async function composeBlueprintFromVault(params: {
  brief: string;
  category?: string;
  mode?: 'dark' | 'light';
  pick?: {
    tokensFrom?: string;
    heroFrom?: string;
    motionFrom?: string;
    webglFrom?: string;
  };
}) {
  const index = await readIndex();
  if (index.length === 0) {
    return {
      emptyVault: true,
      message:
        'Vault is empty (~/.sitecraft/vault/index.json). Capture or ingest at least 1 reference URL first, or pair with sitecraft_design_find_system.',
    };
  }

  const inferredBrief = inferCategoryFromText(params.brief);
  const targetCategory = normalizeCategory(params.category) || (inferredBrief.category !== 'general' ? inferredBrief.category : undefined);
  const categoryDef = targetCategory ? VAULT_CATEGORIES.find((c) => c.id === targetCategory) : undefined;

  const nativeMatches = targetCategory
    ? index
        .filter((x) => {
          const p = normalizeCategory(x.category);
          const subs = (x.subcategories || []).map((s) => normalizeCategory(s));
          return p === targetCategory || subs.includes(targetCategory);
        })
        .sort((a, b) => {
          const aPri = normalizeCategory(a.category) === targetCategory ? 1 : 0;
          const bPri = normalizeCategory(b.category) === targetCategory ? 1 : 0;
          return (bPri - aPri) || (Number(b.favorite) - Number(a.favorite)) || ((b.rating ?? 3) - (a.rating ?? 3));
        })
    : [];

  const pickEntry = async (slugHint: string | undefined, predicate: (x: VaultIndexItem) => boolean) => {
    if (slugHint) {
      const direct = await loadVaultEntry(slugHint);
      if (direct) return direct;
    }
    const briefSearch = await searchVault({ query: params.brief, category: targetCategory, mode: params.mode, limit: 12 });
    const match =
      nativeMatches.find((x) => (params.mode ? x.mode === params.mode : true) && predicate(x)) ||
      nativeMatches.find(predicate) ||
      (briefSearch.results as VaultIndexItem[]).find(predicate) ||
      index.find((x) => (params.mode ? x.mode === params.mode : true) && predicate(x)) ||
      index.find(predicate) ||
      nativeMatches[0] ||
      (briefSearch.results[0] as VaultIndexItem | undefined) ||
      index[0];
    return loadVaultEntry(match.slug);
  };

  const [tokensSrc, heroSrc, motionSrc, webglSrc] = await Promise.all([
    pickEntry(params.pick?.tokensFrom, (x) => (params.mode ? x.mode === params.mode : Boolean(x.bgHex))),
    pickEntry(params.pick?.heroFrom, (x) => x.sectionCount > 0),
    pickEntry(params.pick?.motionFrom, (x) => x.hasGsap || x.hasLenis),
    pickEntry(params.pick?.webglFrom, (x) => x.hasWebgl),
  ]);

  const sourcesUsed = Array.from(
    new Set([tokensSrc?.slug, heroSrc?.slug, motionSrc?.slug, webglSrc?.slug].filter(Boolean))
  );

  // Build ready-to-drop Tailwind v4 @theme starter + contrast verification from tokensSrc
  let starterThemeCss: string | null = null;
  let googleFontsUrl: string | null = null;
  let contrastAudit: Record<string, unknown> | null = null;
  if (tokensSrc) {
    const bgHex = tokensSrc.design.pageBackground || (params.mode === 'dark' ? '#0E100D' : '#F4F4F2');
    const inkHex =
      tokensSrc.design.pageText && wcagContrast(tokensSrc.design.pageText, bgHex) >= 4.5
        ? tokensSrc.design.pageText
        : hexToOklch(bgHex).l < 0.45
          ? '#F4F4F5'
          : '#0E100D';
    const accentHex = tokensSrc.design.colors.find((c) => hexToOklch(c.hex).c >= 0.06)?.hex || '#2563EB';
    const accentInkHex = wcagContrast('#0E100D', accentHex) >= wcagContrast('#FFFFFF', accentHex) ? '#0E100D' : '#FFFFFF';
    const display = tokensSrc.typography.displayFont || 'Plus Jakarta Sans';
    const body = tokensSrc.typography.bodyFont || 'Inter';
    const mono = tokensSrc.typography.monoFont || 'JetBrains Mono';
    const radMd = tokensSrc.design.radii[0]?.value || '10px';

    googleFontsUrl = googleFontsLinkFor({ display, body, mono });
    contrastAudit = {
      inkOnBg: { ratio: wcagContrast(inkHex, bgHex), passAA: wcagContrast(inkHex, bgHex) >= 4.5 },
      accentInkOnAccent: { ratio: wcagContrast(accentInkHex, accentHex), passAA: wcagContrast(accentInkHex, accentHex) >= 4.5 },
    };
    starterThemeCss = `@import "tailwindcss";

@theme {
  --font-display: "${display}", sans-serif;
  --font-sans: "${body}", system-ui, sans-serif;
  --font-mono: "${mono}", ui-monospace, monospace;
  --color-bg: ${hexToOklch(bgHex).css}; /* ${bgHex} */
  --color-ink: ${hexToOklch(inkHex).css}; /* ${inkHex} */
  --color-accent: ${hexToOklch(accentHex).css}; /* ${accentHex} */
  --color-accent-ink: ${hexToOklch(accentInkHex).css}; /* ${accentInkHex} */
  --radius-md: ${radMd};
}`;
  }

  const matchedPrefs = targetCategory
    ? (await listVaultPreferences({ category: targetCategory, includeGlobal: true })).preferences
    : (await listVaultPreferences({ includeGlobal: true })).preferences.filter((p) => p.categories.includes('global'));

  return {
    brief: params.brief,
    targetCategory: targetCategory || 'general',
    nativeDesignCue: categoryDef?.nativeDesignCue || null,
    nativeCategoryMatchCount: nativeMatches.length,
    nativeCategorySlugs: nativeMatches.map((x) => x.slug),
    userTastePreferences: {
      matchedCount: matchedPrefs.length,
      policy: 'Use selectively where `whenToApply` fits this build naturally — never force or spam onto mismatched sections.',
      items: matchedPrefs.map((p) => ({
        id: p.id,
        area: p.area,
        rule: p.rule,
        whenToApply: p.whenToApply,
        avoidWhen: p.avoidWhen,
        categories: p.categories,
      })),
    },
    categoryAdvice:
      targetCategory && nativeMatches.length === 0
        ? `No native '${targetCategory}' references stored yet — synthesized from best cross-category Vault matches; consider scouting 2–3 native ${categoryDef?.label || targetCategory} sites via Mode C.`
        : targetCategory
          ? `Prioritized ${nativeMatches.length} native '${targetCategory}' reference(s) before borrowing cross-category motion/WebGL layers.`
          : 'No specific vertical detected in brief — synthesized from top Vault references.',
    totalVaultSitesConsidered: index.length,
    sourcesUsed,
    starterThemeCss,
    googleFontsUrl,
    contrastAudit,
    blueprint: {
      designTokens: tokensSrc
        ? {
            fromSite: tokensSrc.url,
            mode: tokensSrc.mode,
            pageBackground: tokensSrc.design.pageBackground,
            pageText: tokensSrc.design.pageText,
            topColors: tokensSrc.design.colors.slice(0, 8),
            gradients: tokensSrc.design.gradients.slice(0, 4),
            radii: tokensSrc.design.radii.slice(0, 4),
            spacingScale: tokensSrc.design.spacingScale.slice(0, 8),
            typography: {
              displayFont: tokensSrc.typography.displayFont,
              bodyFont: tokensSrc.typography.bodyFont,
              monoFont: tokensSrc.typography.monoFont,
              licensedWarnings: tokensSrc.typography.licensedHostWarnings,
              scale: tokensSrc.typography.scale.slice(0, 8),
            },
          }
        : null,
      layoutAndHero: heroSrc
        ? {
            fromSite: heroSrc.url,
            heroPattern: heroSrc.layout.heroPattern,
            breakpoints: heroSrc.design.breakpointsDetected,
            desktopThumb: heroSrc.thumbnails?.desktop || null,
            sectionCadence: heroSrc.layout.sections.slice(0, 8).map((s) => ({
              tag: s.tag,
              heightPx: s.rect.height,
              display: s.display,
              headingSample: s.heading,
            })),
          }
        : null,
      motionAndMicroInteractions: motionSrc
        ? {
            fromSite: motionSrc.url,
            lenis: motionSrc.motion.lenisDetected ? motionSrc.motion.lenisOptions || { lerp: 0.1, smoothWheel: true } : null,
            gsapPlugins: motionSrc.motion.gsapPlugins,
            easings: motionSrc.motion.gsapEasings.slice(0, 8),
            durationsSec: motionSrc.motion.gsapDurations.slice(0, 8),
            scrollTriggerConfigs: motionSrc.motion.scrollTriggerConfigs.slice(0, 5),
            hoverMicroInteractions: motionSrc.motion.interactions.slice(0, 6),
          }
        : null,
      webglAndShaders:
        webglSrc && webglSrc.webgl.contextsCount > 0
          ? {
              fromSite: webglSrc.url,
              engines: webglSrc.webgl.enginesDetected,
              customShaderCount: webglSrc.webgl.customShaderCount,
              postProcessingPasses: webglSrc.webgl.postProcessingPasses,
              materials: webglSrc.webgl.threeMaterials,
              uniformNames: webglSrc.webgl.shaderUniformNames.slice(0, 15),
              sceneSummary: webglSrc.webgl.sceneSummary,
            }
          : null,
    },
    nextSteps: [
      '1. Drop starterThemeCss into src/index.css and load googleFontsUrl (swap any licensed font flagged in licensedWarnings).',
      '2. Load sitecraft_design_ui_principle + sitecraft_design_ux_principle before writing components.',
      '3. Reimplement all copy, branding, and custom GLSL shaders originally; gate every WebGL <Canvas> with IntersectionObserver.',
      '4. Run sitecraft_design_inspect_spacing + sitecraft_design_check_comprehension + sitecraft_design_check_first_visit before presenting.',
    ],
  };
}
