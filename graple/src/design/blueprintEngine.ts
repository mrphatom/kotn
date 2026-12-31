import fs from 'node:fs/promises';
import path from 'node:path';
import { routeAssetPlan } from '../assets/sourceRouter.js';
import { getRelevantLessons } from '../learning/selfLearner.js';
import { GSAP_LENIS_CANONICAL_SYNC, recommendGsapStackForVertical } from '../motion/gsapCatalogue.js';
import { getRequiredInstallCommands } from '../motion/motionAnd3dCatalogue.js';
import { buildEmpiricalCraftModel } from './craftPlaybook.js';
import { compileVaultDesignDNA, loadCompiledDesignDNA } from './dnaCompiler.js';
import { selectEffectsForCategory, selectPrinciplesForCategory } from './effectPatterns.js';
import { compileSystemBrain, loadSystemBrain } from './systemBrain.js';
import { getActiveRules } from '../ledger/precedenceLedger.js';
import { SITECRAFT_VAULT_ENTRIES_DIR, SITECRAFT_VAULT_INDEX_PATH } from '../paths.js';

interface VaultIndexSummary {
  slug: string;
  url: string;
  title: string;
  category: string;
  subcategories?: string[];
  rating: number;
  favorite?: boolean;
  mode?: string;
  tags?: string[];
  heroPattern?: string;
  displayFont?: string;
  bodyFont?: string;
  bgHex?: string;
  accentHex?: string;
  hasWebgl?: boolean;
  hasGsap?: boolean;
  hasLenis?: boolean;
  sectionCount?: number;
}

interface VaultFullEntry {
  slug: string;
  url: string;
  category?: string;
  mode?: string;
  design?: {
    pageBackground?: string;
    pageText?: string;
    colors?: Array<{ hex: string; roles?: string[] }>;
    gradients?: Array<{ value: string }>;
    radii?: Array<{ value: string }>;
    spacingScale?: Array<{ value: string }>;
    breakpointsDetected?: number[];
  };
  typography?: {
    displayFont?: string;
    bodyFont?: string;
    monoFont?: string;
    licensedHostWarnings?: string[];
    scale?: Array<{ tag: string; fontSize: string; fontWeight?: string; letterSpacing?: string; lineHeight?: string }>;
  };
  layout?: {
    heroPattern?: string;
    sections?: Array<{ tag: string; rect?: { height?: number }; display?: string; heading?: string }>;
  };
  motion?: {
    lenisDetected?: boolean;
    lenisOptions?: Record<string, unknown>;
    gsapPlugins?: string[];
    gsapEasings?: string[];
    gsapDurations?: number[];
    scrollTriggerConfigs?: Array<Record<string, unknown>>;
    interactions?: Array<Record<string, unknown>>;
  };
  webgl?: {
    contextsCount?: number;
    enginesDetected?: string[];
    customShaderCount?: number;
    postProcessingPasses?: string[];
    shaderUniformNames?: string[];
  };
}

function normalizeHex(raw: string): string | null {
  const s = raw.trim();
  const rgbMatch = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const hex = [rgbMatch[1], rgbMatch[2], rgbMatch[3]]
      .map((v) => Math.max(0, Math.min(255, parseInt(v, 10))).toString(16).padStart(2, '0'))
      .join('');
    return `#${hex}`;
  }
  const clean = s.replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return `#${clean.split('').map((c) => c + c).join('')}`;
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) return `#${clean}`;
  if (/^[0-9a-f]{8}$/i.test(clean)) return `#${clean.slice(0, 6)}`;
  return null;
}

function hexToLuminance(hex: string): number | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const clean = norm.slice(1);
  const rgb = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastRatio(hexA: string, hexB: string): number | null {
  const l1 = hexToLuminance(hexA);
  const l2 = hexToLuminance(hexB);
  if (l1 === null || l2 === null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

const CATEGORY_MATCHERS: Array<{ id: string; specificity: number; keywords: RegExp }> = [
  { id: 'real-estate', specificity: 2, keywords: /\b(real estate|property|estate|penthouse|residence|villa|townhouse|apartment|condo)\b/gi },
  { id: 'hospitality', specificity: 2, keywords: /\b(hotel|resort|travel|booking|hospitality|airliner|airline|jet|charter|aviation|aircraft|flight|private jet|yacht|concierge)\b/gi },
  { id: 'food', specificity: 2, keywords: /\b(restaurant|cafe|bakery|food|menu|culinary|farm|coffee|roastery)\b/gi },
  { id: 'web3', specificity: 2, keywords: /\b(crypto|solana|defi|web3|wallet|protocol|token|dao)\b/gi },
  { id: 'fintech', specificity: 2, keywords: /\b(fintech|bank|banking|payments|card|trading|finance)\b/gi },
  { id: 'devtools', specificity: 2, keywords: /\b(cli|sdk|api|devtools|developer|infra|terminal|deployment)\b/gi },
  { id: 'ai', specificity: 2, keywords: /\b(ai|llm|agent|model|inference|neural)\b/gi },
  { id: 'climate', specificity: 2, keywords: /\b(solar|climate|energy|eco|sustainab)\b/gi },
  { id: 'healthcare', specificity: 2, keywords: /\b(health|clinic|medical|biotech|wellness|longevity)\b/gi },
  { id: 'gaming', specificity: 2, keywords: /\b(game|gaming|esports|3d world)\b/gi },
  { id: 'studio', specificity: 2, keywords: /\b(studio|agency|design lab|creative studio|creative agency)\b/gi },
  { id: 'portfolio', specificity: 2, keywords: /\b(portfolio|designer|engineer|personal)\b/gi },
  { id: 'ecommerce', specificity: 1, keywords: /\b(shop|store|ecommerce|retail|apparel|fashion|product|dtc)\b/gi },
  { id: 'editorial', specificity: 1, keywords: /\b(magazine|editorial|journal|press|publication|book)\b/gi },
  { id: 'saas', specificity: 0, keywords: /\b(saas|workspace|dashboard|analytics|crm|workflow|platform|b2b)\b/gi },
  { id: 'real-estate', specificity: 0, keywords: /\b(architecture|architectural|interior)\b/gi },
];

function inferCategory(brief: string): string {
  const hay = brief.toLowerCase();
  const scored: Array<{ id: string; score: number; specificity: number }> = [];
  for (const m of CATEGORY_MATCHERS) {
    const rx = new RegExp(m.keywords.source, 'gi');
    const hits = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = rx.exec(hay)) !== null) {
      hits.add(match[0].toLowerCase());
    }
    if (hits.size > 0) {
      scored.push({ id: m.id, score: hits.size * 2 + m.specificity, specificity: m.specificity });
    }
  }
  if (scored.length === 0) return 'saas';
  scored.sort((a, b) => b.score - a.score || b.specificity - a.specificity);
  return scored[0].id;
}

function pickScrollCouplingChoreography(category: string, hasMotion: boolean) {
  const base = [
    {
      role: 'hero-media',
      classification: 'parallax-lag',
      velocityRatio: 0.68,
      implementation: 'GSAP ScrollTrigger scrub: 0.9 translating transform: translate3d(0, 14%, 0) inside an overflow-hidden frame.',
    },
    {
      role: 'editorial-image-reveal',
      classification: 'viewport-scrub',
      velocityRatio: 1.0,
      implementation: 'clip-path inset(12% 0 0 0) -> inset(0% 0 0 0) + scale(1.08 -> 1.0) driven by element intersection progress.',
    },
  ];
  if (hasMotion || ['studio', 'portfolio', 'ecommerce', 'real-estate', 'editorial', 'hospitality'].includes(category)) {
    base.push({
      role: 'showcase-sequence',
      classification: 'pinned-track',
      velocityRatio: 0.0,
      implementation: 'Sticky viewport stage (parent height 240vh, NO ancestor overflow: hidden) scrubbing horizontal/stacked frames via translate3d.',
    });
  }
  return base;
}

export async function generateDesignBlueprint(params: {
  brief: string;
  category?: string;
  mode?: 'dark' | 'light';
  requireWebgl?: boolean;
}) {
  const targetCategory = (params.category || inferCategory(params.brief)).toLowerCase();
  const rawIndex = await fs.readFile(SITECRAFT_VAULT_INDEX_PATH, 'utf8').catch(() => '[]');
  const index = JSON.parse(rawIndex) as VaultIndexSummary[];

  const scored = index
    .filter((entry) => entry.slug !== 'example.com')
    .map((entry) => {
      let score = (entry.rating || 3) * 2;
      if (entry.favorite) score += 6;
      if (entry.category === targetCategory) score += 12;
      if (entry.subcategories?.includes(targetCategory)) score += 8;
      if (params.mode && entry.mode === params.mode) score += 4;
      if (params.requireWebgl && entry.hasWebgl) score += 5;
      if (entry.hasGsap || entry.hasLenis) score += 2;
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 4).map((s) => s.entry);
  const fullEntries: VaultFullEntry[] = [];
  for (const item of top) {
    try {
      const raw = await fs.readFile(path.join(SITECRAFT_VAULT_ENTRIES_DIR, `${item.slug}.json`), 'utf8');
      fullEntries.push(JSON.parse(raw) as VaultFullEntry);
    } catch {
      // skip unreadable
    }
  }

  const tokensSrc = fullEntries[0];
  const layoutSrc =
    fullEntries.find((e) => (e.layout?.sections?.length ?? 0) > 0) || fullEntries[1] || tokensSrc;
  const motionSrc = fullEntries.find((e) => e.motion?.lenisDetected || (e.motion?.gsapPlugins?.length ?? 0) > 0) || tokensSrc;
  const webglSrc = fullEntries.find((e) => (e.webgl?.contextsCount ?? 0) > 0);

  const activeRules = await getActiveRules(targetCategory);
  const learnedLessons = await getRelevantLessons(targetCategory);
  const compiledDna = (await loadCompiledDesignDNA()) || (await compileVaultDesignDNA());
  const brain = (await loadSystemBrain()) || (await compileSystemBrain());
  const empiricalCraftModel = await buildEmpiricalCraftModel(targetCategory);
  const categoryPlaybook = compiledDna.byCategory[targetCategory] || null;
  const categoryMotionGrammar = brain.byCategory[targetCategory] || null;
  const dnaBySlug = new Map(compiledDna.sites.map((s) => [s.slug, s]));
  const assetPlan = routeAssetPlan({
    needsWebgl: Boolean(params.requireWebgl || webglSrc),
    needsScrollMotion: true,
    licensedWarnings: tokensSrc?.typography?.licensedHostWarnings,
    displayFont: tokensSrc?.typography?.displayFont,
    bodyFont: tokensSrc?.typography?.bodyFont,
  });

  const bg = tokensSrc?.design?.pageBackground || (params.mode === 'light' ? '#F6F5F1' : '#0E0E0D');
  let fg = tokensSrc?.design?.pageText || (params.mode === 'light' ? '#141413' : '#F2F1EC');
  let fgContrast = contrastRatio(bg, fg);
  let contrastAdjusted = false;
  if (fgContrast !== null && fgContrast < 4.5) {
    const bgLum = hexToLuminance(bg) ?? 0;
    fg = bgLum > 0.5 ? '#141413' : '#F2F1EC';
    fgContrast = contrastRatio(bg, fg);
    contrastAdjusted = true;
  }
  const extractedAccent = (tokensSrc?.design?.colors || [])
    .map((c) => c.hex)
    .find(
      (h) =>
        h &&
        normalizeHex(h) &&
        h.toUpperCase() !== bg.toUpperCase() &&
        h.toUpperCase() !== fg.toUpperCase()
    );
  const accent = top[0]?.accentHex || extractedAccent || '#2E5E4E';
  const effectivePolarity = params.mode || tokensSrc?.mode || 'dark';
  const nativeMatchCount = top.filter(
    (r) => r.category === targetCategory || r.subcategories?.includes(targetCategory)
  ).length;

  return {
    brief: params.brief,
    targetCategory,
    vaultPoolSize: index.length,
    nativeMatchCount,
    categoryPlaybook,
    referencesSelected: top.map((r) => ({
      slug: r.slug,
      url: r.url,
      category: r.category,
      rating: r.rating,
      mode: r.mode,
      displayFont: r.displayFont,
      bodyFont: r.bodyFont,
      heroPattern: r.heroPattern,
      hasWebgl: r.hasWebgl,
      hasGsap: r.hasGsap,
      hasLenis: r.hasLenis,
      designSecret: dnaBySlug.get(r.slug)?.designSecret || null,
      selectionReason:
        r.category === targetCategory
          ? `Native '${targetCategory}' match (rating ${r.rating}/5)`
          : r.subcategories?.includes(targetCategory)
            ? `Subcategory '${targetCategory}' match (rating ${r.rating}/5)`
            : `Cross-category craft reference (${r.category}, rating ${r.rating}/5)`,
    })),
    designDirection: {
      polarity: effectivePolarity,
      palette: {
        background: bg,
        foreground: fg,
        fgBgContrastRatio: fgContrast,
        contrastAutoAdjusted: contrastAdjusted,
        accent,
        extractedColors: (tokensSrc?.design?.colors || []).slice(0, 8),
        radii: (tokensSrc?.design?.radii || []).slice(0, 4),
        spacingScale: (tokensSrc?.design?.spacingScale || []).slice(0, 8),
      },
      typography: {
        displayFont: dnaBySlug.get(tokensSrc?.slug || '')?.typographyFormula.displayFont || 'Instrument Serif',
        bodyFont: dnaBySlug.get(tokensSrc?.slug || '')?.typographyFormula.bodyFont || 'Plus Jakarta Sans',
        monoFont: dnaBySlug.get(tokensSrc?.slug || '')?.typographyFormula.monoFont || 'Geist Mono',
        fluidRamp: {
          heroDisplay: 'clamp(3rem, 7vw, 6.75rem)',
          sectionHeading: 'clamp(2rem, 4vw, 3.5rem)',
          body: 'clamp(1rem, 1.15vw, 1.125rem)',
          microLabel: '0.75rem',
        },
        trackingRules: {
          display: '-0.03em',
          heading: '-0.02em',
          body: '0em',
          microLabel: '0.08em uppercase',
        },
        licensedWarnings: tokensSrc?.typography?.licensedHostWarnings || [],
      },
      layoutArchitecture: {
        fromReference: layoutSrc?.slug || null,
        heroPattern: layoutSrc?.layout?.heroPattern || 'asymmetric-editorial-split',
        breakpoints: layoutSrc?.design?.breakpointsDetected || [390, 768, 1280, 1440],
        sectionCadence: (layoutSrc?.layout?.sections || []).slice(0, 8).map((s, idx) => ({
          index: idx + 1,
          tag: s.tag,
          heightPx: s.rect?.height || null,
          display: s.display || 'block',
          roleHint: s.heading ? `Heading: ${s.heading.slice(0, 60)}` : `Section ${idx + 1}`,
        })),
      },
      motionAndScrollCoupling: {
        fromReference: motionSrc?.slug || null,
        lenisConfig: {
          autoRaf: false,
          lerp: 0.09,
          smoothWheel: true,
          tickerSync: 'gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);',
        },
        easings: (motionSrc?.motion?.gsapEasings || ['power3.out', 'expo.out']).slice(0, 6),
        durationsSec: (motionSrc?.motion?.gsapDurations || [0.65, 0.9, 1.15]).slice(0, 6),
        scrollCouplingChoreography: pickScrollCouplingChoreography(targetCategory, Boolean(motionSrc?.motion?.gsapPlugins?.length)),
      },
      webglDirection: webglSrc
        ? {
            fromReference: webglSrc.slug,
            engines: webglSrc.webgl?.enginesDetected || ['Three.js'],
            customShaderCount: webglSrc.webgl?.customShaderCount || 0,
            postProcessingPasses: webglSrc.webgl?.postProcessingPasses || [],
            guardrail: 'Gate every WebGL canvas with IntersectionObserver and provide static fallback for prefers-reduced-motion.',
          }
        : null,
    },
    assetPlan,
    installCommands: getRequiredInstallCommands({
      usesGsap: true,
      usesLenis: true,
      usesThreeOrR3f: Boolean(params.requireWebgl || webglSrc),
      framework: 'react',
    }),
    autoInstallRule: 'Whenever building a project that uses GSAP/Lenis/Three.js/R3F, run the installCommands automatically before writing animation/3D code (or call graple install <gsap|lenis|r3f|all> <projectDir>).',
    trainedMotionGrammar: {
      categoryRecipes: categoryMotionGrammar?.motionRecipes || [],
      globalTopScrollTriggers: {
        parallaxScrub: brain.motionGrammar.scrollTriggerByKind['parallax-scrub']?.samples.slice(0, 2) || [],
        pinnedTrack: brain.motionGrammar.scrollTriggerByKind['pinned-track']?.samples.slice(0, 2) || [],
        revealOnce: brain.motionGrammar.scrollTriggerByKind['reveal-once']?.samples.slice(0, 2) || [],
      },
      topCubicBeziers: brain.microInteractionGrammar.topCubicBeziers.slice(0, 5),
      medianHoverDurationSec: brain.microInteractionGrammar.medianHoverDurationSec,
      topUniforms: categoryMotionGrammar?.topUniforms || brain.webglGrammar.topUniforms.slice(0, 8).map((u) => u.value),
      medianSectionHeightPx: categoryMotionGrammar?.medianSectionHeightPx ?? brain.layoutGrammar.sectionHeightStats.median,
      recommendedGsapPlugins: recommendGsapStackForVertical(targetCategory),
      lenisSyncRecipe: GSAP_LENIS_CANONICAL_SYNC,
    },
    recommendedEffects: selectEffectsForCategory(targetCategory, 4),
    craftPrinciples: selectPrinciplesForCategory(targetCategory),
    learnedLessons: learnedLessons.slice(0, 12),
    empiricalCraftModel,
    vaultComposerHint: {
      tool: 'graple_compose',
      cli: 'node /home/boxd/graple/dist/cli.js compose "<brief>" --strategy direct|combine|elevate',
      note: 'Use graple_library to inspect full builds (tokens, sections, GSAP, Lenis, WebGL, interactions, assets) of any Vault site, and graple_compose to mix/elevate multiple references per section.',
    },
    activeGuards: {
      hardBlockCount: activeRules.filter((r) => r.severity === 'hard-block').length,
      warnCount: activeRules.filter((r) => r.severity === 'warn').length,
      contextualCount: activeRules.filter((r) => r.severity === 'contextual').length,
      ruleIds: activeRules.map((r) => r.id),
    },
  };
}
