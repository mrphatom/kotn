import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { listAllFreeLibraries } from '../assets/sourceRouter.js';
import { loadRules } from '../ledger/precedenceLedger.js';
import { GRAPLE_ROOT, SITECRAFT_VAULT_ENTRIES_DIR } from '../paths.js';
import { compileVaultDesignDNA } from './dnaCompiler.js';
import {
  CRAFT_DESIGN_PRINCIPLES,
  CRAFT_EFFECT_PATTERNS,
  selectEffectsForCategory,
  selectPrinciplesForCategory,
} from './effectPatterns.js';

export const GRAPLE_BRAIN_PATH = path.join(GRAPLE_ROOT, 'system-brain.json');

export interface ScrollTriggerPattern {
  start: string | null;
  end: string | null;
  scrub: string | null;
  pin: boolean;
  toggleActions: string | null;
  once: boolean;
  kind: 'parallax-scrub' | 'pinned-track' | 'reveal-once' | 'reveal-reversible' | 'scroll-progress';
  sourceSlug: string;
  raw: string;
}

export interface TransitionSignature {
  property: string;
  durationSec: number | null;
  easing: string | null;
  count: number;
}

export interface SystemBrain {
  compiledAt: string;
  totals: {
    humanSites: number;
    scrollTriggersMined: number;
    interactionsMined: number;
    cssVarsMined: number;
    easingsMined: number;
    webglUniformsMined: number;
    customShadersMined: number;
    sectionsMined: number;
    effectsLibrary: number;
    craftPrinciples: number;
    freeLibraries: number;
    activeLedgerRules: number;
    stagingLedgerRules: number;
    demotedLedgerRules: number;
  };
  motionGrammar: {
    scrollTriggerByKind: Record<string, { count: number; samples: ScrollTriggerPattern[] }>;
    scrollCouplingMeasured?: Record<string, { count: number; avgVelocityRatio: number; sampleSelector: string }>;
    topStartAnchors: Array<{ value: string; count: number }>;
    topEndAnchors: Array<{ value: string; count: number }>;
    topToggleActions: Array<{ value: string; count: number }>;
    scrubPatterns: Array<{ value: string; count: number }>;
    topGsapPlugins: Array<{ value: string; count: number }>;
    topGsapEasings: Array<{ value: string; count: number }>;
    medianDurationSec: number | null;
    lenisLerpRange: { min: number | null; median: number | null; max: number | null };
  };
  microInteractionGrammar: {
    topTransitions: TransitionSignature[];
    topCubicBeziers: Array<{ value: string; count: number }>;
    medianHoverDurationSec: number | null;
  };
  webglGrammar: {
    topUniforms: Array<{ value: string; count: number }>;
    topPostProcessing: Array<{ value: string; count: number }>;
    topEngines: Array<{ value: string; count: number }>;
  };
  layoutGrammar: {
    sectionHeightStats: { min: number | null; p25: number | null; median: number | null; p75: number | null; max: number | null };
    displayModes: Array<{ value: string; count: number }>;
    topSpacingTokens: Array<{ value: string; count: number }>;
    topRadiusTokens: Array<{ value: string; count: number }>;
    designSystemTokenPrefixes: Array<{ prefix: string; count: number }>;
  };
  byCategory: Record<
    string,
    {
      siteCount: number;
      motionRecipes: ScrollTriggerPattern[];
      topEasings: string[];
      topPlugins: string[];
      recommendedEffects: string[];
      craftPrincipleIds: string[];
      topUniforms: string[];
      medianSectionHeightPx: number | null;
      webglRate: number;
    }
  >;
}

function topCounts(items: string[], limit = 10): Array<{ value: string; count: number }> {
  const map = new Map<string, number>();
  for (const raw of items) {
    const k = raw.trim();
    if (!k) continue;
    map.set(k, (map.get(k) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function quantile(nums: number[], q: number): number | null {
  if (nums.length === 0) return null;
  const s = [...nums].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const val = s[base + 1] !== undefined ? s[base] + rest * (s[base + 1] - s[base]) : s[base];
  return Number(val.toFixed(2));
}

function parseScrollTrigger(raw: unknown, sourceSlug: string): ScrollTriggerPattern | null {
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
  if (!text || text.length < 8) return null;

  const start = text.match(/start\s*:\s*["'`]([^"'`]+)["'`]/i)?.[1]?.trim() || null;
  const end = text.match(/end\s*:\s*["'`]([^"'`]+)["'`]/i)?.[1]?.trim() || null;
  const scrubMatch = text.match(/scrub\s*:\s*(!0|true|false|[0-9.]+)/i)?.[1] || null;
  const scrub = scrubMatch === '!0' ? 'true' : scrubMatch;
  const pin = /pin\s*:\s*(!0|true|["'`])/i.test(text);
  const toggleActions = text.match(/toggleActions\s*:\s*["'`]([^"'`]+)["'`]/i)?.[1]?.trim() || null;
  const once = /once\s*:\s*(!0|true)/i.test(text);

  let kind: ScrollTriggerPattern['kind'] = 'reveal-once';
  if (pin) kind = 'pinned-track';
  else if (scrub && scrub !== 'false') {
    kind = start === 'top bottom' && end === 'bottom top' ? 'parallax-scrub' : 'scroll-progress';
  } else if (toggleActions && /reverse/i.test(toggleActions)) {
    kind = 'reveal-reversible';
  }

  return {
    start,
    end,
    scrub,
    pin,
    toggleActions,
    once,
    kind,
    sourceSlug,
    raw: text.slice(0, 220),
  };
}

function parseDurationSec(raw: string): number | null {
  const m = raw.match(/([0-9]*\.?[0-9]+)\s*(ms|s)\b/i);
  if (!m) return null;
  const val = parseFloat(m[1]);
  if (!Number.isFinite(val)) return null;
  return m[2].toLowerCase() === 'ms' ? Number((val / 1000).toFixed(3)) : Number(val.toFixed(3));
}

export async function compileSystemBrain(): Promise<SystemBrain> {
  // Ensure Design DNA stays freshly compiled alongside System Brain
  await compileVaultDesignDNA();

  const files = (await fs.readdir(SITECRAFT_VAULT_ENTRIES_DIR))
    .filter((f) => f.endsWith('.json') && f !== 'example.com.json')
    .sort();

  const allScrollTriggers: ScrollTriggerPattern[] = [];
  const couplingByClass = new Map<string, { ratios: number[]; sampleSelector: string }>();
  const allEasings: string[] = [];
  const allPlugins: string[] = [];
  const allDurations: number[] = [];
  const allLerps: number[] = [];
  const allTransitionsRaw: string[] = [];
  const allCubicBeziers: string[] = [];
  const allHoverDurations: number[] = [];
  const allUniforms: string[] = [];
  const allPostProc: string[] = [];
  const allEngines: string[] = [];
  const allSectionHeights: number[] = [];
  const allDisplayModes: string[] = [];
  const allSpacing: string[] = [];
  const allRadii: string[] = [];
  const allCssVarPrefixes: string[] = [];
  let totalCssVars = 0;
  let totalInteractions = 0;
  let totalShaders = 0;

  const perCatSites = new Map<
    string,
    {
      count: number;
      st: ScrollTriggerPattern[];
      easings: string[];
      plugins: string[];
      uniforms: string[];
      heights: number[];
      webglSites: number;
    }
  >();

  for (const file of files) {
    try {
      const raw = await fs.readFile(path.join(SITECRAFT_VAULT_ENTRIES_DIR, file), 'utf8');
      const e = JSON.parse(raw) as Record<string, any>;
      const slug = String(e.slug || file.replace(/\.json$/, ''));
      const cat = String(e.category || 'general');

      if (!perCatSites.has(cat)) {
        perCatSites.set(cat, { count: 0, st: [], easings: [], plugins: [], uniforms: [], heights: [], webglSites: 0 });
      }
      const bucket = perCatSites.get(cat)!;
      bucket.count++;

      // Design system CSS variables
      const cssVars = e.design?.cssVariables || {};
      const varKeys = Object.keys(cssVars);
      totalCssVars += varKeys.length;
      for (const k of varKeys) {
        const prefix = k.replace(/^--/, '').split(/[-_]/)[0]?.toLowerCase();
        if (prefix && prefix.length >= 2) allCssVarPrefixes.push(`--${prefix}`);
      }
      for (const sp of e.design?.spacingScale || []) {
        if (sp?.value) allSpacing.push(String(sp.value));
      }
      for (const rd of e.design?.radii || []) {
        if (rd?.value && !String(rd.value).includes('e+')) allRadii.push(String(rd.value));
      }

      // Layout sections
      for (const sec of e.layout?.sections || []) {
        const h = Number(sec?.rect?.height);
        if (Number.isFinite(h) && h >= 80 && h <= 6000) {
          allSectionHeights.push(h);
          bucket.heights.push(h);
        }
        if (sec?.display) allDisplayModes.push(String(sec.display));
      }

      // Motion & GSAP ScrollTrigger configs
      const motion = e.motion || {};
      if (typeof motion.lenisOptions?.lerp === 'number') allLerps.push(motion.lenisOptions.lerp);
      for (const p of motion.gsapPlugins || []) {
        const ps = String(p);
        allPlugins.push(ps);
        bucket.plugins.push(ps);
      }
      for (const ez of motion.gsapEasings || []) {
        const es = String(ez);
        allEasings.push(es);
        bucket.easings.push(es);
      }
      for (const d of motion.gsapDurations || []) {
        const dn = Number(d);
        if (Number.isFinite(dn) && dn > 0 && dn <= 10) allDurations.push(dn);
      }
      for (const stRaw of motion.scrollTriggerConfigs || []) {
        const parsed = parseScrollTrigger(stRaw, slug);
        if (parsed) {
          allScrollTriggers.push(parsed);
          bucket.st.push(parsed);
        }
      }
      for (const cc of motion.scrollCouplingCurves || []) {
        const cls = String(cc?.classification || '');
        const vr = Number(cc?.velocityRatio);
        if (!cls || !Number.isFinite(vr)) continue;
        if (!couplingByClass.has(cls)) {
          couplingByClass.set(cls, { ratios: [], sampleSelector: String(cc?.selector || '') });
        }
        couplingByClass.get(cls)!.ratios.push(vr);
      }

      // Hover & micro-interaction transitions
      const ixs = Array.isArray(motion.interactions) ? motion.interactions : [];
      totalInteractions += ixs.length;
      for (const ix of ixs) {
        const tr = String(ix?.transition || '').trim();
        if (!tr || tr === 'none') continue;
        allTransitionsRaw.push(tr);
        const dur = parseDurationSec(tr);
        if (dur !== null && dur > 0 && dur <= 3) allHoverDurations.push(dur);
        const cb = tr.match(/cubic-bezier\([^)]+\)/gi) || [];
        for (const c of cb) allCubicBeziers.push(c.replace(/\s+/g, ' '));
      }

      // WebGL shaders & uniforms
      const webgl = e.webgl || {};
      if ((webgl.contextsCount || 0) > 0) bucket.webglSites++;
      totalShaders += Number(webgl.customShaderCount || 0);
      for (const u of webgl.shaderUniformNames || []) {
        const us = String(u);
        allUniforms.push(us);
        bucket.uniforms.push(us);
      }
      for (const pp of webgl.postProcessingPasses || []) allPostProc.push(String(pp));
      for (const eng of webgl.enginesDetected || []) allEngines.push(String(eng));
    } catch {
      // skip unreadable entry
    }
  }

  // Group ScrollTriggers by kind
  const scrollTriggerByKind: SystemBrain['motionGrammar']['scrollTriggerByKind'] = {};
  for (const kind of ['parallax-scrub', 'pinned-track', 'scroll-progress', 'reveal-once', 'reveal-reversible'] as const) {
    const matches = allScrollTriggers.filter((s) => s.kind === kind);
    scrollTriggerByKind[kind] = { count: matches.length, samples: matches.slice(0, 6) };
  }

  const scrollCouplingMeasured: NonNullable<SystemBrain['motionGrammar']['scrollCouplingMeasured']> = {};
  for (const [cls, data] of couplingByClass.entries()) {
    const avg = data.ratios.reduce((a, b) => a + b, 0) / Math.max(1, data.ratios.length);
    scrollCouplingMeasured[cls] = {
      count: data.ratios.length,
      avgVelocityRatio: Number(avg.toFixed(3)),
      sampleSelector: data.sampleSelector,
    };
  }

  // Summarize top transitions
  const transitionMap = new Map<string, number>();
  for (const t of allTransitionsRaw) {
    const key = t.split(',')[0].trim();
    transitionMap.set(key, (transitionMap.get(key) || 0) + 1);
  }
  const topTransitions: TransitionSignature[] = Array.from(transitionMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([raw, count]) => ({
      property: raw.split(/\s+/)[0] || 'all',
      durationSec: parseDurationSec(raw),
      easing: raw.match(/cubic-bezier\([^)]+\)|ease-in-out|ease-out|ease-in|linear/i)?.[0] || null,
      count,
    }));

  // Per-category distilled motion + design systems
  const byCategory: SystemBrain['byCategory'] = {};
  for (const [cat, data] of perCatSites.entries()) {
    byCategory[cat] = {
      siteCount: data.count,
      motionRecipes: data.st.slice(0, 5),
      topEasings: topCounts(data.easings, 6).map((x) => x.value),
      topPlugins: topCounts(data.plugins, 6).map((x) => x.value),
      recommendedEffects: selectEffectsForCategory(cat, 4).map((e) => e.id),
      craftPrincipleIds: selectPrinciplesForCategory(cat).map((p) => p.id),
      topUniforms: topCounts(data.uniforms, 8).map((x) => x.value),
      medianSectionHeightPx: quantile(data.heights, 0.5),
      webglRate: Number((data.webglSites / Math.max(1, data.count)).toFixed(2)),
    };
  }

  const rules = await loadRules();
  const libs = listAllFreeLibraries();

  const brain: SystemBrain = {
    compiledAt: new Date().toISOString(),
    totals: {
      humanSites: files.length,
      scrollTriggersMined: allScrollTriggers.length,
      interactionsMined: totalInteractions,
      cssVarsMined: totalCssVars,
      easingsMined: allEasings.length,
      webglUniformsMined: allUniforms.length,
      customShadersMined: totalShaders,
      sectionsMined: allSectionHeights.length,
      effectsLibrary: CRAFT_EFFECT_PATTERNS.length,
      craftPrinciples: CRAFT_DESIGN_PRINCIPLES.length,
      freeLibraries: libs.length,
      activeLedgerRules: rules.filter((r) => r.status === 'active').length,
      stagingLedgerRules: rules.filter((r) => r.status === 'staging').length,
      demotedLedgerRules: rules.filter((r) => r.status === 'demoted').length,
    },
    motionGrammar: {
      scrollTriggerByKind,
      scrollCouplingMeasured,
      topStartAnchors: topCounts(allScrollTriggers.map((s) => s.start || '').filter(Boolean), 8),
      topEndAnchors: topCounts(allScrollTriggers.map((s) => s.end || '').filter(Boolean), 8),
      topToggleActions: topCounts(allScrollTriggers.map((s) => s.toggleActions || '').filter(Boolean), 6),
      scrubPatterns: topCounts(allScrollTriggers.map((s) => s.scrub || '').filter(Boolean), 6),
      topGsapPlugins: topCounts(allPlugins, 8),
      topGsapEasings: topCounts(allEasings, 10),
      medianDurationSec: quantile(allDurations, 0.5),
      lenisLerpRange: {
        min: quantile(allLerps, 0),
        median: quantile(allLerps, 0.5),
        max: quantile(allLerps, 1),
      },
    },
    microInteractionGrammar: {
      topTransitions,
      topCubicBeziers: topCounts(allCubicBeziers, 8),
      medianHoverDurationSec: quantile(allHoverDurations, 0.5),
    },
    webglGrammar: {
      topUniforms: topCounts(allUniforms, 14),
      topPostProcessing: topCounts(allPostProc, 8),
      topEngines: topCounts(allEngines, 6),
    },
    layoutGrammar: {
      sectionHeightStats: {
        min: quantile(allSectionHeights, 0),
        p25: quantile(allSectionHeights, 0.25),
        median: quantile(allSectionHeights, 0.5),
        p75: quantile(allSectionHeights, 0.75),
        max: quantile(allSectionHeights, 1),
      },
      displayModes: topCounts(allDisplayModes, 6),
      topSpacingTokens: topCounts(allSpacing, 10),
      topRadiusTokens: topCounts(allRadii, 8),
      designSystemTokenPrefixes: topCounts(allCssVarPrefixes, 12).map((x) => ({ prefix: x.value, count: x.count })),
    },
    byCategory,
  };

  await fs.mkdir(GRAPLE_ROOT, { recursive: true });
  const tmpPath = `${GRAPLE_BRAIN_PATH}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(brain, null, 2), 'utf8');
  await fs.rename(tmpPath, GRAPLE_BRAIN_PATH);
  return brain;
}

export async function loadSystemBrain(): Promise<SystemBrain | null> {
  try {
    const raw = await fs.readFile(GRAPLE_BRAIN_PATH, 'utf8');
    return JSON.parse(raw) as SystemBrain;
  } catch {
    return null;
  }
}
