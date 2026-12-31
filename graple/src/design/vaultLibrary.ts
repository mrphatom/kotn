import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GRAPLE_ROOT, SITECRAFT_VAULT_ENTRIES_DIR } from '../paths.js';
import { selectEffectsForCategory, selectPrinciplesForCategory } from './effectPatterns.js';

export const GRAPLE_VAULT_LIBRARY_PATH = path.join(GRAPLE_ROOT, 'vault-library.json');

export type ComposeStrategy = 'direct' | 'combine' | 'elevate';

export interface VaultFullReferenceRecord {
  slug: string;
  url: string;
  title: string;
  category: string;
  subcategories: string[];
  mode: string;
  rating: number;
  favorite: boolean;
  tags: string[];
  vibe: string;
  notes: string[];
  strengths: string[];
  assets: {
    captureDirs: string[];
    thumbnails: { desktop?: string; mobile?: string };
    gltfPath: string | null;
    canvasCount: number;
    svgCount: number;
    videoCount: number;
    frameworkPayloads: string[];
    libraries: string[];
  };
  designSystem: {
    pageBackground: string | null;
    pageText: string | null;
    cssVariables: Record<string, string>;
    colors: Array<Record<string, unknown>>;
    gradients: Array<Record<string, unknown>>;
    radii: Array<Record<string, unknown>>;
    spacingScale: Array<Record<string, unknown>>;
    breakpointsDetected: number[];
    typography: {
      displayFont: string | null;
      bodyFont: string | null;
      monoFont: string | null;
      licensedHostWarnings: string[];
      scale: Array<Record<string, unknown>>;
    };
  };
  pagesAndSections: {
    heroPattern: string | null;
    sectionCount: number;
    sections: Array<Record<string, unknown>>;
    headings: Array<Record<string, unknown>>;
    landmarks: Array<Record<string, unknown>>;
  };
  motionSystem: {
    lenisDetected: boolean;
    lenisOptions: Record<string, unknown> | null;
    pinSpacerCount: number;
    gsapPlugins: string[];
    gsapEasings: string[];
    gsapDurations: number[];
    scrollTriggerConfigs: string[];
    scrollMotionHighlights: Array<Record<string, unknown>>;
    scrollCouplingCurves: Array<Record<string, unknown>>;
    keyframes: Array<Record<string, unknown>>;
    interactions: Array<Record<string, unknown>>;
  };
  webglSystem: {
    enginesDetected: string[];
    contextsCount: number;
    totalDrawCalls: number;
    customShaderCount: number;
    activeShaderCount: number;
    postProcessingPasses: string[];
    threeMaterials: string[];
    shaderUniformNames: string[];
    sampleUniforms: Array<Record<string, unknown>>;
    sceneSummary: Array<Record<string, unknown>>;
  };
  capabilities: string[];
}

export interface CompiledVaultLibrary {
  compiledAt: string;
  totalReferences: number;
  capabilityCounts: Record<string, number>;
  references: VaultFullReferenceRecord[];
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(GRAPLE_ROOT, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, filePath);
}

function deriveCapabilities(rec: Omit<VaultFullReferenceRecord, 'capabilities'>): string[] {
  const caps: string[] = [];
  if (Object.keys(rec.designSystem.cssVariables).length > 0) caps.push('css-variables');
  if (rec.designSystem.colors.length > 0) caps.push('color-tokens');
  if (rec.designSystem.gradients.length > 0) caps.push('gradients');
  if (rec.pagesAndSections.sections.length > 0) caps.push('sections');
  if (rec.pagesAndSections.heroPattern) caps.push(`hero:${rec.pagesAndSections.heroPattern}`);
  if (rec.motionSystem.lenisDetected) caps.push('lenis');
  if (rec.motionSystem.gsapPlugins.length > 0 || rec.motionSystem.gsapEasings.length > 0) caps.push('gsap');
  if (rec.motionSystem.scrollTriggerConfigs.length > 0) caps.push('scrolltrigger');
  if (rec.motionSystem.scrollCouplingCurves.length > 0) caps.push('scroll-coupling');
  if (rec.motionSystem.keyframes.length > 0) caps.push('keyframes');
  if (rec.motionSystem.interactions.length > 0) caps.push('micro-interactions');
  if (rec.webglSystem.contextsCount > 0) caps.push('webgl');
  if (rec.webglSystem.customShaderCount > 0) caps.push('custom-shaders');
  if (rec.webglSystem.sceneSummary.length > 0) caps.push('3d-scene');
  if (rec.assets.gltfPath) caps.push('gltf-model');
  if (rec.assets.videoCount > 0) caps.push('video-media');
  if (rec.assets.svgCount > 0) caps.push('svg-assets');
  return caps;
}

export async function compileVaultLibrary(): Promise<CompiledVaultLibrary> {
  const files = (await fs.readdir(SITECRAFT_VAULT_ENTRIES_DIR))
    .filter((f) => f.endsWith('.json') && f !== 'example.com.json')
    .sort();

  const references: VaultFullReferenceRecord[] = [];
  const capabilityCounts: Record<string, number> = {};

  for (const file of files) {
    try {
      const raw = await fs.readFile(path.join(SITECRAFT_VAULT_ENTRIES_DIR, file), 'utf8');
      const e = JSON.parse(raw) as Record<string, any>;
      const stack = e.stack || {};
      const design = e.design || {};
      const typo = e.typography || {};
      const layout = e.layout || {};
      const motion = e.motion || {};
      const webgl = e.webgl || {};

      const partial: Omit<VaultFullReferenceRecord, 'capabilities'> = {
        slug: String(e.slug || file.replace(/\.json$/, '')),
        url: String(e.url || ''),
        title: String(e.title || ''),
        category: String(e.category || 'general'),
        subcategories: Array.isArray(e.subcategories) ? e.subcategories : [],
        mode: String(e.mode || 'unknown'),
        rating: Number(e.rating || 3),
        favorite: Boolean(e.favorite),
        tags: Array.isArray(e.tags) ? e.tags : [],
        vibe: String(e.vibe || ''),
        notes: Array.isArray(e.notes) ? e.notes : [],
        strengths: Array.isArray(e.strengths) ? e.strengths : [],
        assets: {
          captureDirs: Array.isArray(e.captureDirs) ? e.captureDirs : [],
          thumbnails: e.thumbnails || {},
          gltfPath: webgl.gltfPath || null,
          canvasCount: Number(stack.canvasCount || 0),
          svgCount: Number(stack.svgCount || 0),
          videoCount: Number(stack.videoCount || 0),
          frameworkPayloads: Array.isArray(stack.frameworkPayloads) ? stack.frameworkPayloads : [],
          libraries: Array.isArray(stack.libraries) ? stack.libraries : [],
        },
        designSystem: {
          pageBackground: design.pageBackground || null,
          pageText: design.pageText || null,
          cssVariables: design.cssVariables && typeof design.cssVariables === 'object' ? design.cssVariables : {},
          colors: Array.isArray(design.colors) ? design.colors : [],
          gradients: Array.isArray(design.gradients) ? design.gradients : [],
          radii: Array.isArray(design.radii) ? design.radii : [],
          spacingScale: Array.isArray(design.spacingScale) ? design.spacingScale : [],
          breakpointsDetected: Array.isArray(design.breakpointsDetected) ? design.breakpointsDetected : [],
          typography: {
            displayFont: typo.displayFont || null,
            bodyFont: typo.bodyFont || null,
            monoFont: typo.monoFont || null,
            licensedHostWarnings: Array.isArray(typo.licensedHostWarnings) ? typo.licensedHostWarnings : [],
            scale: Array.isArray(typo.scale) ? typo.scale : [],
          },
        },
        pagesAndSections: {
          heroPattern: layout.heroPattern || null,
          sectionCount: Number(layout.sectionCount || (layout.sections?.length ?? 0)),
          sections: Array.isArray(layout.sections) ? layout.sections : [],
          headings: Array.isArray(layout.headings) ? layout.headings : [],
          landmarks: Array.isArray(layout.landmarks) ? layout.landmarks : [],
        },
        motionSystem: {
          lenisDetected: Boolean(motion.lenisDetected),
          lenisOptions: motion.lenisOptions || null,
          pinSpacerCount: Number(motion.pinSpacerCount || 0),
          gsapPlugins: Array.isArray(motion.gsapPlugins) ? motion.gsapPlugins : [],
          gsapEasings: Array.isArray(motion.gsapEasings) ? motion.gsapEasings : [],
          gsapDurations: Array.isArray(motion.gsapDurations) ? motion.gsapDurations : [],
          scrollTriggerConfigs: Array.isArray(motion.scrollTriggerConfigs) ? motion.scrollTriggerConfigs : [],
          scrollMotionHighlights: Array.isArray(motion.scrollMotionHighlights) ? motion.scrollMotionHighlights : [],
          scrollCouplingCurves: Array.isArray(motion.scrollCouplingCurves) ? motion.scrollCouplingCurves : [],
          keyframes: Array.isArray(motion.keyframes) ? motion.keyframes : [],
          interactions: Array.isArray(motion.interactions) ? motion.interactions : [],
        },
        webglSystem: {
          enginesDetected: Array.isArray(webgl.enginesDetected) ? webgl.enginesDetected : [],
          contextsCount: Number(webgl.contextsCount || 0),
          totalDrawCalls: Number(webgl.totalDrawCalls || 0),
          customShaderCount: Number(webgl.customShaderCount || 0),
          activeShaderCount: Number(webgl.activeShaderCount || 0),
          postProcessingPasses: Array.isArray(webgl.postProcessingPasses) ? webgl.postProcessingPasses : [],
          threeMaterials: Array.isArray(webgl.threeMaterials) ? webgl.threeMaterials : [],
          shaderUniformNames: Array.isArray(webgl.shaderUniformNames) ? webgl.shaderUniformNames : [],
          sampleUniforms: Array.isArray(webgl.sampleUniforms) ? webgl.sampleUniforms : [],
          sceneSummary: Array.isArray(webgl.sceneSummary) ? webgl.sceneSummary : [],
        },
      };

      const capabilities = deriveCapabilities(partial);
      for (const c of capabilities) capabilityCounts[c] = (capabilityCounts[c] || 0) + 1;
      references.push({ ...partial, capabilities });
    } catch {
      // skip corrupt entry
    }
  }

  const library: CompiledVaultLibrary = {
    compiledAt: new Date().toISOString(),
    totalReferences: references.length,
    capabilityCounts,
    references,
  };
  await atomicWriteJson(GRAPLE_VAULT_LIBRARY_PATH, library);
  return library;
}

export async function loadVaultLibrary(): Promise<CompiledVaultLibrary> {
  try {
    const raw = await fs.readFile(GRAPLE_VAULT_LIBRARY_PATH, 'utf8');
    return JSON.parse(raw) as CompiledVaultLibrary;
  } catch {
    return compileVaultLibrary();
  }
}

export async function getVaultReferenceFull(slug: string): Promise<VaultFullReferenceRecord | null> {
  const lib = await loadVaultLibrary();
  const target = slug.trim().toLowerCase();
  return lib.references.find((r) => r.slug.toLowerCase() === target) || null;
}

function scoreForRole(
  rec: VaultFullReferenceRecord,
  briefTokens: string[],
  targetCategory: string | undefined,
  preferredMode: string | undefined,
  role: string
): number {
  let score = rec.rating * 3 + (rec.favorite ? 6 : 0);
  if (targetCategory) {
    if (rec.category === targetCategory) score += 14;
    else if (rec.subcategories.includes(targetCategory)) score += 9;
  }
  if (preferredMode && rec.mode === preferredMode) score += 4;

  const hay = `${rec.slug} ${rec.title} ${rec.vibe} ${rec.tags.join(' ')} ${rec.notes.join(' ')}`.toLowerCase();
  for (const tok of briefTokens) {
    if (tok.length >= 3 && hay.includes(tok)) score += 2;
  }

  if (role === 'hero') {
    if (rec.pagesAndSections.heroPattern) score += 8;
    if (rec.assets.thumbnails.desktop) score += 3;
    if (rec.webglSystem.contextsCount > 0 || rec.assets.videoCount > 0) score += 4;
  } else if (role === 'sections') {
    score += Math.min(18, rec.pagesAndSections.sections.length * 2.5);
    score += Math.min(8, rec.pagesAndSections.headings.length);
  } else if (role === 'motion') {
    if (rec.motionSystem.lenisDetected) score += 6;
    score += Math.min(12, rec.motionSystem.scrollTriggerConfigs.length * 3);
    score += Math.min(10, rec.motionSystem.gsapPlugins.length * 2.5);
    score += Math.min(8, rec.motionSystem.scrollCouplingCurves.length * 2);
  } else if (role === 'webgl') {
    if (rec.webglSystem.contextsCount > 0) score += 12;
    score += Math.min(14, rec.webglSystem.customShaderCount * 2);
    if (rec.webglSystem.sceneSummary.length > 0) score += 8;
    if (rec.assets.gltfPath) score += 6;
  } else if (role === 'microInteractions') {
    score += Math.min(16, rec.motionSystem.interactions.length * 2);
    score += Math.min(10, rec.motionSystem.keyframes.length * 2);
  } else if (role === 'designSystem') {
    score += Math.min(16, Object.keys(rec.designSystem.cssVariables).length * 0.4);
    score += Math.min(8, rec.designSystem.colors.length * 0.5);
    if (rec.designSystem.typography.displayFont) score += 4;
  } else if (role === 'footer') {
    if (rec.pagesAndSections.sections.some((s) => String((s as any)?.tag || '').toLowerCase() === 'footer')) score += 14;
    if (rec.pagesAndSections.landmarks.some((l) => /contentinfo|footer/i.test(JSON.stringify(l)))) score += 8;
  }
  return score;
}

/**
 * Multi-reference section composer:
 * Inspects the ENTIRE Vault library, picks 1 or more best-matching references
 * per layer/section (NOT locked to a single primary or backup site), and returns
 * the full build dossier for direct use, multi-site combination, or elevation.
 */
export async function composeFromVaultLibrary(params: {
  brief: string;
  category?: string;
  mode?: 'dark' | 'light';
  strategy?: ComposeStrategy;
  picks?: Partial<Record<'hero' | 'sections' | 'motion' | 'webgl' | 'microInteractions' | 'designSystem' | 'footer', string[]>>;
  maxPerRole?: number;
}) {
  const lib = await loadVaultLibrary();
  const strategy: ComposeStrategy = params.strategy || 'elevate';
  const maxPerRole = Math.max(1, Math.min(4, params.maxPerRole ?? (strategy === 'direct' ? 1 : 2)));
  const briefTokens = params.brief
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const roles = ['designSystem', 'hero', 'sections', 'motion', 'webgl', 'microInteractions', 'footer'] as const;
  const selections: Record<string, Array<{ slug: string; url: string; category: string; rating: number; score: number; extract: Record<string, unknown> }>> = {};

  for (const role of roles) {
    const manualSlugs = params.picks?.[role];
    let chosen: Array<{ rec: VaultFullReferenceRecord; score: number }> = [];
    if (manualSlugs && manualSlugs.length > 0) {
      chosen = manualSlugs
        .map((s) => lib.references.find((r) => r.slug.toLowerCase() === s.toLowerCase()))
        .filter((r): r is VaultFullReferenceRecord => Boolean(r))
        .map((rec) => ({ rec, score: 999 }));
    } else {
      chosen = lib.references
        .map((rec) => ({ rec, score: scoreForRole(rec, briefTokens, params.category, params.mode, role) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, maxPerRole);
    }

    selections[role] = chosen.map(({ rec, score }) => {
      let extract: Record<string, unknown> = {};
      if (role === 'designSystem') {
        extract = {
          pageBackground: rec.designSystem.pageBackground,
          pageText: rec.designSystem.pageText,
          cssVariablesCount: Object.keys(rec.designSystem.cssVariables).length,
          cssVariablesSample: Object.fromEntries(Object.entries(rec.designSystem.cssVariables).slice(0, 24)),
          colors: rec.designSystem.colors.slice(0, 10),
          gradients: rec.designSystem.gradients.slice(0, 4),
          radii: rec.designSystem.radii.slice(0, 5),
          spacingScale: rec.designSystem.spacingScale.slice(0, 8),
          typography: rec.designSystem.typography,
        };
      } else if (role === 'hero') {
        extract = {
          heroPattern: rec.pagesAndSections.heroPattern,
          topSection: rec.pagesAndSections.sections[0] || null,
          topHeadings: rec.pagesAndSections.headings.slice(0, 3),
          desktopThumb: rec.assets.thumbnails.desktop || null,
          mobileThumb: rec.assets.thumbnails.mobile || null,
        };
      } else if (role === 'sections') {
        extract = {
          sectionCount: rec.pagesAndSections.sectionCount,
          sections: rec.pagesAndSections.sections.slice(0, 10),
          landmarks: rec.pagesAndSections.landmarks.slice(0, 8),
        };
      } else if (role === 'motion') {
        extract = {
          lenisDetected: rec.motionSystem.lenisDetected,
          lenisOptions: rec.motionSystem.lenisOptions,
          gsapPlugins: rec.motionSystem.gsapPlugins,
          gsapEasings: rec.motionSystem.gsapEasings,
          gsapDurations: rec.motionSystem.gsapDurations,
          scrollTriggerConfigs: rec.motionSystem.scrollTriggerConfigs,
          scrollCouplingCurves: rec.motionSystem.scrollCouplingCurves.slice(0, 8),
          scrollMotionHighlights: rec.motionSystem.scrollMotionHighlights.slice(0, 6),
        };
      } else if (role === 'webgl') {
        extract = {
          enginesDetected: rec.webglSystem.enginesDetected,
          contextsCount: rec.webglSystem.contextsCount,
          customShaderCount: rec.webglSystem.customShaderCount,
          postProcessingPasses: rec.webglSystem.postProcessingPasses,
          threeMaterials: rec.webglSystem.threeMaterials,
          shaderUniformNames: rec.webglSystem.shaderUniformNames,
          sampleUniforms: rec.webglSystem.sampleUniforms.slice(0, 10),
          sceneSummary: rec.webglSystem.sceneSummary,
          gltfPath: rec.assets.gltfPath,
        };
      } else if (role === 'microInteractions') {
        extract = {
          interactions: rec.motionSystem.interactions.slice(0, 10),
          keyframes: rec.motionSystem.keyframes.slice(0, 8),
        };
      } else if (role === 'footer') {
        extract = {
          footerSections: rec.pagesAndSections.sections.filter((s) => String((s as any)?.tag || '').toLowerCase() === 'footer'),
          landmarks: rec.pagesAndSections.landmarks.filter((l) => /contentinfo|footer/i.test(JSON.stringify(l))),
        };
      }
      return {
        slug: rec.slug,
        url: rec.url,
        category: rec.category,
        rating: rec.rating,
        score: Number(score.toFixed(1)),
        extract,
      };
    });
  }

  const effectiveCat = params.category || selections.hero?.[0]?.category || 'studio';
  const strategyGuidance =
    strategy === 'direct'
      ? 'Use the single top-picked build blueprint per layer directly (authoring original copy, branding, and swapping any licensed fonts).'
      : strategy === 'combine'
        ? 'Combine the strongest compatible layers across the selected references (tokens, hero, section cadence, motion, WebGL, interactions, footer) into one cohesive original system.'
        : 'Use the selected references as inspiration, then actively elevate them using the recommendedEffects, craftPrinciples, and Graple Precedence Ledger rules for an award-level outcome.';

  return {
    brief: params.brief,
    strategy,
    strategyGuidance,
    totalVaultReferencesScanned: lib.totalReferences,
    capabilityCoverage: lib.capabilityCounts,
    selections,
    elevationKit:
      strategy === 'direct'
        ? null
        : {
            recommendedEffects: selectEffectsForCategory(effectiveCat, 6),
            craftPrinciples: selectPrinciplesForCategory(effectiveCat),
          },
  };
}
