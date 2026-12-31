import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GRAPLE_ROOT } from '../paths.js';
import { loadCompiledDesignDNA } from './dnaCompiler.js';
import { loadSystemBrain } from './systemBrain.js';

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(GRAPLE_ROOT, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, filePath);
}

export interface EmpiricalCraftModel {
  derivedFromSites: number;
  compiledAt: string;
  colorSystem: {
    modeSplit: Record<string, number>;
    contrastStats: { min: number | null; median: number | null; max: number | null; wcagAaPassRate: number };
    avgAccentCount: number;
    sampleVerifiedPairs: Array<{ slug: string; category: string; bg: string; fg: string; contrast: number | null }>;
  };
  typographySystem: {
    pairedFontRate: number;
    singleFamilyRate: number;
    h1ToBodyScaleRatio: { p25: number | null; median: number | null; p75: number | null };
    topPairings: Array<{ pair: string; count: number }>;
    sampleLetterSpacings: Array<{ slug: string; displayFont: string | null; h1LetterSpacing: string | null }>;
  };
  gridAndSpacingSystem: {
    sectionHeightPx: { min: number | null; p25: number | null; median: number | null; p75: number | null; max: number | null };
    radiusDistribution: Record<string, number>;
    topSpacingTokens: Array<{ value: string; count: number }>;
    displayModes: Array<{ value: string; count: number }>;
    topTokenPrefixes: Array<{ prefix: string; count: number }>;
  };
  microInteractions: {
    transitionsAnalyzed: number;
    medianHoverDurationSec: number | null;
    topCubicBeziers: Array<{ value: string; count: number }>;
    topTransitions: Array<{ property: string; durationSec: number | null; easing: string | null; count: number }>;
  };
  scrollAndMotionPhysics: {
    scrollTriggersAnalyzed: number;
    triggerKindCounts: Record<string, number>;
    topStartAnchors: Array<{ value: string; count: number }>;
    topEndAnchors: Array<{ value: string; count: number }>;
    topToggleActions: Array<{ value: string; count: number }>;
    lenisLerpRange: { min: number | null; median: number | null; max: number | null };
    topGsapPlugins: Array<{ value: string; count: number }>;
    topGsapEasings: Array<{ value: string; count: number }>;
    medianDurationSec: number | null;
    pluginCooccurrences: Array<{ pair: string; count: number }>;
  };
  webglAnd3dDiscipline: {
    webglAdoptionRate: number;
    customShadersTotal: number;
    topUniforms: Array<{ value: string; count: number }>;
    topPostProcessing: Array<{ value: string; count: number }>;
    topEngines: Array<{ value: string; count: number }>;
  };
  antiSlopSelfCheck: {
    activeRules: number;
    stagingRules: number;
    demotedRules: number;
    effectsLibrary: number;
    craftPrinciples: number;
    measuredCouplingHint: string;
  };
  perSiteStudies: Array<{
    slug: string;
    category: string;
    study: string;
  }>;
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

export async function buildEmpiricalCraftModel(scope?: string): Promise<EmpiricalCraftModel> {
  const dna = await loadCompiledDesignDNA();
  const brain = await loadSystemBrain();
  const allSites = dna?.sites || [];
  const sites = scope ? allSites.filter((s) => s.category === scope || s.subcategories.includes(scope)) : allSites;
  const pool = sites.length > 0 ? sites : allSites;

  const modeSplit: Record<string, number> = {};
  const contrasts: number[] = [];
  const accentCounts: number[] = [];
  const scaleRatios: number[] = [];
  let pairedCount = 0;
  let singleCount = 0;
  let webglCount = 0;

  const pluginPairMap = new Map<string, number>();

  for (const s of pool) {
    modeSplit[s.mode] = (modeSplit[s.mode] || 0) + 1;
    if (s.colorFormula.contrastRatio !== null) contrasts.push(s.colorFormula.contrastRatio);
    accentCounts.push(s.colorFormula.accents.length);
    if (s.typographyFormula.scaleRatio !== null) scaleRatios.push(s.typographyFormula.scaleRatio);
    if (s.typographyFormula.displayFont && s.typographyFormula.bodyFont) {
      if (s.typographyFormula.displayFont.toLowerCase() === s.typographyFormula.bodyFont.toLowerCase()) singleCount++;
      else pairedCount++;
    }
    if (s.webglSecret.hasWebgl) webglCount++;

    const plugins = Array.from(new Set(s.motionSecret.gsapPlugins)).sort();
    for (let i = 0; i < plugins.length; i++) {
      for (let j = i + 1; j < plugins.length; j++) {
        const key = `${plugins[i]} + ${plugins[j]}`;
        pluginPairMap.set(key, (pluginPairMap.get(key) || 0) + 1);
      }
    }
  }

  const pluginCooccurrences = Array.from(pluginPairMap.entries())
    .map(([pair, count]) => ({ pair, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const fontTotal = Math.max(1, pairedCount + singleCount);
  const wcagPass = contrasts.filter((c) => c >= 4.5).length;

  const triggerKindCounts: Record<string, number> = {};
  for (const [k, v] of Object.entries(brain?.motionGrammar.scrollTriggerByKind || {})) {
    triggerKindCounts[k] = v.count;
  }

  const model: EmpiricalCraftModel = {
    derivedFromSites: pool.length,
    compiledAt: new Date().toISOString(),
    colorSystem: {
      modeSplit,
      contrastStats: {
        min: quantile(contrasts, 0),
        median: quantile(contrasts, 0.5),
        max: quantile(contrasts, 1),
        wcagAaPassRate: contrasts.length ? Number((wcagPass / contrasts.length).toFixed(2)) : 0,
      },
      avgAccentCount: accentCounts.length
        ? Number((accentCounts.reduce((a, b) => a + b, 0) / accentCounts.length).toFixed(2))
        : 0,
      sampleVerifiedPairs: pool
        .filter((s) => s.colorFormula.background && s.colorFormula.foreground)
        .slice(0, 6)
        .map((s) => ({
          slug: s.slug,
          category: s.category,
          bg: s.colorFormula.background!,
          fg: s.colorFormula.foreground!,
          contrast: s.colorFormula.contrastRatio,
        })),
    },
    typographySystem: {
      pairedFontRate: Number((pairedCount / fontTotal).toFixed(2)),
      singleFamilyRate: Number((singleCount / fontTotal).toFixed(2)),
      h1ToBodyScaleRatio: {
        p25: quantile(scaleRatios, 0.25),
        median: quantile(scaleRatios, 0.5),
        p75: quantile(scaleRatios, 0.75),
      },
      topPairings: (dna?.globalStats.topFontPairings || []).slice(0, 8),
      sampleLetterSpacings: pool
        .filter((s) => s.typographyFormula.h1LetterSpacing)
        .slice(0, 8)
        .map((s) => ({
          slug: s.slug,
          displayFont: s.typographyFormula.displayFont,
          h1LetterSpacing: s.typographyFormula.h1LetterSpacing,
        })),
    },
    gridAndSpacingSystem: {
      sectionHeightPx: brain?.layoutGrammar.sectionHeightStats || { min: null, p25: null, median: null, p75: null, max: null },
      radiusDistribution: dna?.globalStats.radiusDistribution || {},
      topSpacingTokens: brain?.layoutGrammar.topSpacingTokens || [],
      displayModes: brain?.layoutGrammar.displayModes || [],
      topTokenPrefixes: brain?.layoutGrammar.designSystemTokenPrefixes || [],
    },
    microInteractions: {
      transitionsAnalyzed: brain?.totals.interactionsMined || 0,
      medianHoverDurationSec: brain?.microInteractionGrammar.medianHoverDurationSec ?? null,
      topCubicBeziers: (brain?.microInteractionGrammar.topCubicBeziers || []).slice(0, 6),
      topTransitions: (brain?.microInteractionGrammar.topTransitions || []).slice(0, 6),
    },
    scrollAndMotionPhysics: {
      scrollTriggersAnalyzed: brain?.totals.scrollTriggersMined || 0,
      triggerKindCounts,
      topStartAnchors: (brain?.motionGrammar.topStartAnchors || []).slice(0, 6),
      topEndAnchors: (brain?.motionGrammar.topEndAnchors || []).slice(0, 6),
      topToggleActions: (brain?.motionGrammar.topToggleActions || []).slice(0, 4),
      lenisLerpRange: brain?.motionGrammar.lenisLerpRange || { min: null, median: null, max: null },
      topGsapPlugins: (brain?.motionGrammar.topGsapPlugins || []).slice(0, 8),
      topGsapEasings: (brain?.motionGrammar.topGsapEasings || []).slice(0, 8),
      medianDurationSec: brain?.motionGrammar.medianDurationSec ?? null,
      pluginCooccurrences,
    },
    webglAnd3dDiscipline: {
      webglAdoptionRate: pool.length ? Number((webglCount / pool.length).toFixed(2)) : 0,
      customShadersTotal: brain?.totals.customShadersMined || 0,
      topUniforms: (brain?.webglGrammar.topUniforms || []).slice(0, 10),
      topPostProcessing: (brain?.webglGrammar.topPostProcessing || []).slice(0, 6),
      topEngines: (brain?.webglGrammar.topEngines || []).slice(0, 6),
    },
    antiSlopSelfCheck: {
      activeRules: brain?.totals.activeLedgerRules || 0,
      stagingRules: brain?.totals.stagingLedgerRules || 0,
      demotedRules: brain?.totals.demotedLedgerRules || 0,
      effectsLibrary: brain?.totals.effectsLibrary || 0,
      craftPrinciples: brain?.totals.craftPrinciples || 0,
      measuredCouplingHint: 'scrollCouplingCurves are now persisted in VaultEntry.motion on new SiteCraft captures.',
    },
    perSiteStudies: pool
      .slice()
      .sort((a, b) => b.rating - a.rating || Number(b.favorite) - Number(a.favorite))
      .slice(0, 8)
      .map((s) => ({
        slug: s.slug,
        category: s.category,
        study: s.designSecret,
      })),
  };

  // Only persist the global unfiltered craft-model.json; never let a scoped query overwrite it.
  if (!scope) {
    await atomicWriteJson(path.join(GRAPLE_ROOT, 'craft-model.json'), model);
  }
  return model;
}

export type CraftDomainKey = keyof Pick<
  EmpiricalCraftModel,
  | 'colorSystem'
  | 'typographySystem'
  | 'gridAndSpacingSystem'
  | 'microInteractions'
  | 'scrollAndMotionPhysics'
  | 'webglAnd3dDiscipline'
  | 'antiSlopSelfCheck'
>;

export async function getCraftModel(domain?: CraftDomainKey, scope?: string) {
  const model = await buildEmpiricalCraftModel(scope);
  if (domain && model[domain]) {
    return { derivedFromSites: model.derivedFromSites, domain, data: model[domain] };
  }
  return model;
}
