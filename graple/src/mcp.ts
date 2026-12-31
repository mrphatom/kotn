#!/usr/bin/env node
import fs from 'node:fs/promises';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { listAllFreeLibraries } from './assets/sourceRouter.js';
import { verifyPageLive } from './audit/liveVerifier.js';
import { auditCodeContent } from './audit/staticAuditor.js';
import { captureReferenceViaSitecraft, getSitecraftVaultStats, syncSitecraftVault } from './bridge/sitecraftBridge.js';
import { runCalibrationBenchmark } from './calibration/benchmark.js';
import {
  extractFeaturesFromCode,
  loadHumanCorpusFromSiteCraft,
  loadSlopCorpus,
  saveSlopEntry,
  SLOP_CANDIDATE_PATTERNS,
} from './corpus/ingest.js';
import { generateDesignBlueprint } from './design/blueprintEngine.js';
import { getCraftModel } from './design/craftPlaybook.js';
import { compileVaultDesignDNA, loadCompiledDesignDNA } from './design/dnaCompiler.js';
import { CRAFT_DESIGN_PRINCIPLES, CRAFT_EFFECT_PATTERNS } from './design/effectPatterns.js';
import { compileSystemBrain, loadSystemBrain } from './design/systemBrain.js';
import { compileVaultLibrary, composeFromVaultLibrary, getVaultReferenceFull, loadVaultLibrary } from './design/vaultLibrary.js';
import { getRelevantLessons, loadLessons, recordLesson } from './learning/selfLearner.js';
import { listGsapCatalogue, searchGsapPlugin } from './motion/gsapCatalogue.js';
import { installStackForProject, listMotion3dCatalogue } from './motion/motionAnd3dCatalogue.js';
import {
  initLedger,
  loadConflicts,
  loadRules,
  promoteStagedRule,
  upsertRuleWithPrecedence,
} from './ledger/precedenceLedger.js';
import { GRAPLE_MODE_PATH, GRAPLE_ROOT } from './paths.js';
import { computeContrastiveLift, mineCooccurrenceMotifs } from './scoring/contrastiveLift.js';
import { ingestSkillIntoLedger } from './skills/ingestSkill.js';

const server = new McpServer({
  name: 'graple-engine',
  version: '0.1.0',
});

const json = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
});

server.registerTool(
  'graple_blueprint',
  {
    description:
      'Synthesize a complete actual web design blueprint (palette, polarity, fluid clamp() typography ramp, section cadence, hero pattern, Lenis/GSAP scroll-coupling choreography, WebGL direction, and open-source asset plan) from SiteCraft human-winner references filtered through Graple active rules.',
    inputSchema: {
      brief: z.string(),
      category: z.string().optional(),
      mode: z.enum(['dark', 'light']).optional(),
      requireWebgl: z.boolean().optional(),
    },
  },
  async (args) => {
    await initLedger();
    return json(await generateDesignBlueprint(args));
  }
);

server.registerTool(
  'graple_ingest_slop',
  {
    description:
      'Record an AI-slop reference site into ~/.graple/slop-corpus/ (strictly isolated from SiteCraft human Vault). Pass extracted HTML/code or explicit feature tags.',
    inputSchema: {
      url: z.string(),
      category: z.string().default('saas'),
      codeSample: z.string().optional(),
      features: z.array(z.string()).optional(),
    },
  },
  async (args) => {
    const derived = args.codeSample ? extractFeaturesFromCode(args.codeSample) : [];
    const features = Array.from(new Set([...(args.features || []), ...derived])).sort();
    const saved = await saveSlopEntry({
      url: args.url,
      category: args.category,
      features,
      capturedAt: new Date().toISOString(),
    });
    return json({ ...saved, features, candidatePatterns: SLOP_CANDIDATE_PATTERNS });
  }
);

server.registerTool(
  'graple_ingest_skill',
  {
    description:
      'Ingest an anti-slop or design craft skill (file or folder) into the typed Precedence Ledger with explicit conflict logging instead of concatenating prose.',
    inputSchema: {
      skillName: z.string(),
      skillPath: z.string(),
      origin: z.enum(['skill', 'web']).optional(),
    },
  },
  async (args) => {
    await initLedger();
    return json(await ingestSkillIntoLedger(args));
  }
);

server.registerTool(
  'graple_stage_rule',
  {
    description:
      'Stage a web-searched or newly discovered AI-slop catcher rule. Web rules always land in staging until validated against the human-vs-slop calibration suite.',
    inputSchema: {
      id: z.string(),
      title: z.string(),
      description: z.string(),
      regex: z.string().optional(),
      allOfMotif: z.array(z.string()).optional(),
      severity: z.enum(['hard-block', 'warn', 'contextual']).default('warn'),
      scopes: z.array(z.string()).default(['global']),
      sourceName: z.string().default('web-catcher'),
      fix: z.string().optional(),
    },
  },
  async (args) => {
    await initLedger();
    if (!args.regex && !(args.allOfMotif && args.allOfMotif.length > 0)) {
      throw new Error('graple_stage_rule requires either `regex` or a non-empty `allOfMotif`.');
    }
    return json(
      await upsertRuleWithPrecedence({
        id: args.id,
        title: args.title,
        description: args.description,
        status: 'staging',
        severity: args.severity,
        detector: args.allOfMotif?.length
          ? { kind: 'motif', spec: { allOf: args.allOfMotif, message: args.description, fix: args.fix } }
          : { kind: 'ast', spec: { regex: args.regex, flags: 'i', message: args.description, fix: args.fix } },
        scopes: args.scopes,
        sources: [{ name: args.sourceName, origin: 'web', ref: 'graple_stage_rule' }],
        updatedAt: new Date().toISOString(),
      })
    );
  }
);

server.registerTool(
  'graple_recompute_lift',
  {
    description:
      'Recompute contrastive lift P(feature|slop)/P(feature|human) and mine 2-feature co-occurrence motifs across Graple slop corpus vs SiteCraft human winners.',
    inputSchema: {
      scope: z.string().default('global'),
      minLift: z.number().default(2.5),
    },
  },
  async (args) => {
    const slop = await loadSlopCorpus();
    const human = await loadHumanCorpusFromSiteCraft();
    return json({
      slopCount: slop.length,
      humanCount: human.length,
      lift: computeContrastiveLift(slop, human, args.scope).slice(0, 30),
      motifs: mineCooccurrenceMotifs(slop, human, { scope: args.scope, minLift: args.minLift }).slice(0, 20),
    });
  }
);

server.registerTool(
  'graple_ledger_inspect',
  {
    description: 'Inspect Graple Precedence Ledger rules, conflicts, demotions, or promote a calibrated staged rule.',
    inputSchema: {
      action: z.enum(['rules', 'conflicts', 'promote']).default('rules'),
      ruleId: z.string().optional(),
    },
  },
  async (args) => {
    await initLedger();
    if (args.action === 'conflicts') return json(await loadConflicts());
    if (args.action === 'promote') {
      if (!args.ruleId) throw new Error('ruleId is required for promote');
      return json(await promoteStagedRule(args.ruleId));
    }
    return json(await loadRules());
  }
);

server.registerTool(
  'graple_audit_code',
  {
    description:
      'Run Graple real-time static AST/CSS/motif audit and GSAP/Lenis motion failure-mode assertions on source code.',
    inputSchema: {
      code: z.string(),
      file: z.string().optional(),
      scope: z.string().optional(),
    },
  },
  async (args) => json(await auditCodeContent(args))
);

server.registerTool(
  'graple_verify_page',
  {
    description:
      'Live Playwright post-render verification gate (1440x900 desktop + 390x844 mobile): checks console/page errors, horizontal overflow, broken images, distinct font families count, OG/meta tags, mobile 844px fold (H1 + primary CTA), computed-style slop combos (gradient-clipped H1 + blur blob), broken sticky ancestors (overflow: hidden), thin small text, and real scroll-linked motion mutations. Bypassed in clone/mirror mode.',
    inputSchema: {
      url: z.string(),
      waitMs: z.number().min(200).max(8000).optional(),
      ignoreMode: z.boolean().optional(),
    },
  },
  async (args) => json(await verifyPageLive(args))
);

server.registerTool(
  'graple_set_mode',
  {
    description:
      'Set Graple active build mode. When set to clone or mirror, all Graple anti-slop hooks bypass automatically to preserve 1:1 fidelity.',
    inputSchema: {
      mode: z.enum(['original', 'redesign', 'clone', 'mirror']),
    },
  },
  async (args) => {
    await fs.mkdir(GRAPLE_ROOT, { recursive: true });
    await fs.writeFile(GRAPLE_MODE_PATH, JSON.stringify({ mode: args.mode, updatedAt: new Date().toISOString() }, null, 2));
    return json({ mode: args.mode, bypassActive: args.mode === 'clone' || args.mode === 'mirror' });
  }
);

server.registerTool(
  'graple_calibrate',
  {
    description:
      'Run the frozen calibration benchmark measuring slop true-positive rate and human false-positive rate across active motif rules.',
    inputSchema: {
      minTpr: z.number().default(0.85),
      maxFpr: z.number().default(0.1),
    },
  },
  async (args) => {
    const slop = await loadSlopCorpus();
    const human = await loadHumanCorpusFromSiteCraft();
    return json(await runCalibrationBenchmark({ slop, human, minTpr: args.minTpr, maxFpr: args.maxFpr }));
  }
);

server.registerTool(
  'graple_effects',
  {
    description:
      'List Graple trained compositor-safe motion/shader effects (31) and vertical-scoped anti-slop craft principles (15).',
    inputSchema: {
      category: z.string().optional(),
    },
  },
  async (args) => {
    const effects = args.category
      ? CRAFT_EFFECT_PATTERNS.filter((e) => e.category === args.category)
      : CRAFT_EFFECT_PATTERNS;
    return json({
      totalEffects: effects.length,
      totalPrinciples: CRAFT_DESIGN_PRINCIPLES.length,
      effects,
      principles: CRAFT_DESIGN_PRINCIPLES,
    });
  }
);

server.registerTool(
  'graple_libraries',
  {
    description:
      'List curated free/open-source libraries for hero & footer blocks, motion/scroll, 3D/WebGL, CC0 models/HDRIs, icons, OFL fonts, and Chrome Modern Web Guidance.',
    inputSchema: {},
  },
  async () => {
    const libraries = listAllFreeLibraries();
    return json({ totalLibraries: libraries.length, libraries });
  }
);

server.registerTool(
  'graple_dna',
  {
    description:
      'Inspect or recompile Graple Design DNA (~/.graple/design-dna.json) distilled from all SiteCraft Vault human reference sites.',
    inputSchema: {
      action: z.enum(['inspect', 'compile']).default('inspect'),
      category: z.string().optional(),
    },
  },
  async (args) => {
    const dna =
      args.action === 'compile'
        ? await compileVaultDesignDNA()
        : (await loadCompiledDesignDNA()) || (await compileVaultDesignDNA());
    if (args.category && dna.byCategory[args.category]) {
      return json({
        category: args.category,
        playbook: dna.byCategory[args.category],
        sites: dna.sites
          .filter((s) => s.category === args.category)
          .map((s) => ({ slug: s.slug, secret: s.designSecret })),
      });
    }
    return json({
      compiledAt: dna.compiledAt,
      totalSites: dna.totalSites,
      categories: Object.keys(dna.byCategory),
      globalStats: dna.globalStats,
    });
  }
);

server.registerTool(
  'graple_sync',
  {
    description:
      'Native Graple -> SiteCraft bridge: reindex ~/.sitecraft/vault/ and return live Vault stats.',
    inputSchema: {},
  },
  async () => {
    const reindex = await syncSitecraftVault();
    const stats = await getSitecraftVaultStats();
    return json({ reindex, stats });
  }
);

server.registerTool(
  'graple_capture_reference',
  {
    description:
      'Native Graple -> SiteCraft bridge: capture a live human-winner URL via SiteCraft Playwright into the Vault.',
    inputSchema: {
      url: z.string(),
    },
  },
  async (args) => json(await captureReferenceViaSitecraft(args.url))
);

server.registerTool(
  'graple_brain',
  {
    description:
      'Compile or inspect Graple deep-trained System Brain (~/.graple/system-brain.json): real GSAP ScrollTrigger start/end/scrub/pin/toggleActions grammar, hover cubic-bezier curves, WebGL uniforms, section height rhythms, and vertical-matched motion recipes across all human references, video effects, skills, and ledger rules.',
    inputSchema: {
      action: z.enum(['inspect', 'compile']).default('inspect'),
      category: z.string().optional(),
    },
  },
  async (args) => {
    const brain =
      args.action === 'compile'
        ? await compileSystemBrain()
        : (await loadSystemBrain()) || (await compileSystemBrain());
    if (args.category && brain.byCategory[args.category]) {
      return json({ category: args.category, grammar: brain.byCategory[args.category] });
    }
    return json({
      compiledAt: brain.compiledAt,
      totals: brain.totals,
      motionGrammar: brain.motionGrammar,
      microInteractionGrammar: brain.microInteractionGrammar,
      webglGrammar: brain.webglGrammar,
      layoutGrammar: brain.layoutGrammar,
    });
  }
);

server.registerTool(
  'graple_craft',
  {
    description:
      'Retrieve Graple from-scratch human craft mental model (colorSystem, typographySystem, gridAndSpacingSystem, microInteractions, scrollAndMotionPhysics, webglAnd3dDiscipline, antiSlopSelfCheck) so Graple can design original award-level work even without matching Vault sites.',
    inputSchema: {
      domain: z
        .enum([
          'colorSystem',
          'typographySystem',
          'gridAndSpacingSystem',
          'microInteractions',
          'scrollAndMotionPhysics',
          'webglAnd3dDiscipline',
          'antiSlopSelfCheck',
        ])
        .optional(),
      scope: z.string().optional(),
    },
  },
  async (args) => json(await getCraftModel(args.domain, args.scope))
);

server.registerTool(
  'graple_learn',
  {
    description:
      'Persistent self-improvement: record a user correction, mistake, or taste lesson into ~/.graple/lessons.json (auto-reinforces repeats and optionally promotes a regex directly into the Precedence Ledger).',
    inputSchema: {
      lesson: z.string(),
      fix: z.string(),
      mistake: z.string().optional(),
      area: z
        .enum([
          'color',
          'typography',
          'layout',
          'spacing',
          'motion',
          'gsap-lenis',
          'webgl-3d',
          'micro-interaction',
          'copy',
          'assets',
          'general',
        ])
        .default('general'),
      scopes: z.array(z.string()).default(['global']),
      origin: z.enum(['user-correction', 'self-audit', 'taste-feedback']).default('user-correction'),
      promoteRegex: z.string().optional(),
      severity: z.enum(['hard-block', 'warn', 'contextual']).optional(),
    },
  },
  async (args) => {
    await initLedger();
    return json(await recordLesson(args));
  }
);

server.registerTool(
  'graple_lessons',
  {
    description: 'List Graple self-learned lessons, optionally filtered by vertical scope or craft area.',
    inputSchema: {
      scope: z.string().optional(),
      area: z
        .enum([
          'color',
          'typography',
          'layout',
          'spacing',
          'motion',
          'gsap-lenis',
          'webgl-3d',
          'micro-interaction',
          'copy',
          'assets',
          'general',
        ])
        .optional(),
    },
  },
  async (args) => {
    const items = args.scope || args.area ? await getRelevantLessons(args.scope, args.area) : await loadLessons();
    return json({ totalLessons: items.length, lessons: items });
  }
);

server.registerTool(
  'graple_library',
  {
    description:
      'Access the FULL build dossier of every Vault reference (design tokens, CSS variables, colors, gradients, radii, spacing, typography, all sections/headings/landmarks, GSAP plugins/easings/ScrollTriggers/scrollCouplingCurves/keyframes/Lenis, interactions, WebGL engines/shaders/uniforms/materials/sceneSummary/gltfPath, and assets).',
    inputSchema: {
      action: z.enum(['list', 'get', 'compile']).default('list'),
      slug: z.string().optional(),
    },
  },
  async (args) => {
    if (args.action === 'compile') {
      const lib = await compileVaultLibrary();
      return json({ compiledAt: lib.compiledAt, totalReferences: lib.totalReferences, capabilityCounts: lib.capabilityCounts });
    }
    if (args.action === 'get') {
      if (!args.slug) throw new Error('graple_library action="get" requires `slug`.');
      const rec = await getVaultReferenceFull(args.slug);
      if (!rec) throw new Error(`Vault reference '${args.slug}' not found.`);
      return json(rec);
    }
    const lib = await loadVaultLibrary();
    return json({
      compiledAt: lib.compiledAt,
      totalReferences: lib.totalReferences,
      capabilityCounts: lib.capabilityCounts,
      references: lib.references.map((r) => ({
        slug: r.slug,
        url: r.url,
        category: r.category,
        rating: r.rating,
        mode: r.mode,
        heroPattern: r.pagesAndSections.heroPattern,
        capabilities: r.capabilities,
      })),
    });
  }
);

server.registerTool(
  'graple_compose',
  {
    description:
      'Multi-reference section composer: searches the ENTIRE Vault library, picks 1 or more best-matching references per layer/section (designSystem, hero, sections, motion, webgl, microInteractions, footer), and supports three strategies: direct (use straight out of the box), combine (fuse multiple references into something new), or elevate (improve beyond them using Graple effects, principles, and ledger rules).',
    inputSchema: {
      brief: z.string(),
      category: z.string().optional(),
      mode: z.enum(['dark', 'light']).optional(),
      strategy: z.enum(['direct', 'combine', 'elevate']).default('elevate'),
      maxPerRole: z.number().min(1).max(4).optional(),
      picks: z
        .object({
          designSystem: z.array(z.string()).optional(),
          hero: z.array(z.string()).optional(),
          sections: z.array(z.string()).optional(),
          motion: z.array(z.string()).optional(),
          webgl: z.array(z.string()).optional(),
          microInteractions: z.array(z.string()).optional(),
          footer: z.array(z.string()).optional(),
        })
        .optional(),
    },
  },
  async (args) => json(await composeFromVaultLibrary(args))
);

server.registerTool(
  'graple_gsap',
  {
    description:
      'Access the FULL GSAP v3.13+ official catalogue (all 24 plugins including former Club plugins now 100% free: ScrollTrigger, ScrollSmoother, ScrollTo, DrawSVG, MorphSVG, MotionPath, MotionPathHelper, Flip, Draggable, Inertia, Observer, SplitText 3.13, ScrambleText, TextPlugin, CustomEase, CustomWiggle, CustomBounce, EasePack, Physics2D, PhysicsProps, GSDevTools, PixiPlugin, EaselPlugin, @gsap/react useGSAP), 20 core/utils methods, gotchas, copy-ready recipes, and canonical Lenis sync.',
    inputSchema: {
      category: z
        .enum(['scroll', 'svg', 'ui-interaction', 'text', 'easing', 'physics', 'devtools-canvas', 'react'])
        .optional(),
      query: z.string().optional(),
    },
  },
  async (args) => {
    if (args.query) {
      const matches = searchGsapPlugin(args.query);
      return json({ query: args.query, count: matches.length, plugins: matches });
    }
    return json(listGsapCatalogue(args.category));
  }
);

server.registerTool(
  'graple_motion_3d',
  {
    description:
      'Access official deep knowledge & recipes for Lenis (darkroomengineering/lenis), Three.js (docs & manual), WebGL/WebGL2 API (MDN), and React Three Fiber (r3f.docs.pmnd.rs + Drei), plus auto-install missing npm packages (gsap, @gsap/react, lenis, three, @react-three/fiber, @react-three/drei) into any project directory.',
    inputSchema: {
      domain: z.enum(['lenis', 'threejs', 'webgl', 'r3f']).optional(),
      installBundle: z.enum(['gsap', 'lenis', 'three', 'r3f', 'all']).optional(),
      projectDir: z.string().optional(),
    },
  },
  async (args) => {
    if (args.installBundle) {
      return json(
        await installStackForProject({
          bundle: args.installBundle,
          projectDir: args.projectDir || process.cwd(),
        })
      );
    }
    return json(listMotion3dCatalogue(args.domain));
  }
);

async function main() {
  await initLedger();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Graple MCP fatal error:', err);
  process.exit(1);
});
