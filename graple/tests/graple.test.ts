import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyPageLive } from '../src/audit/liveVerifier.js';
import { auditCodeContent } from '../src/audit/staticAuditor.js';
import { runCalibrationBenchmark } from '../src/calibration/benchmark.js';
import { generateDesignBlueprint } from '../src/design/blueprintEngine.js';
import { computeContrastiveLift, mineCooccurrenceMotifs } from '../src/scoring/contrastiveLift.js';
import { classifyScrollCoupling } from '../../sitecraft/dist/extractors/animationsAndWebgl.js';
import { buildEmpiricalCraftModel } from '../src/design/craftPlaybook.js';
import { CRAFT_DESIGN_PRINCIPLES, CRAFT_EFFECT_PATTERNS } from '../src/design/effectPatterns.js';
import { compileVaultLibrary, composeFromVaultLibrary } from '../src/design/vaultLibrary.js';
import { validateRuleRegex } from '../src/ledger/precedenceLedger.js';
import { checkMotionFailureModes } from '../src/motion/assertions.js';
import { listGsapCatalogue, recommendGsapStackForVertical, searchGsapPlugin } from '../src/motion/gsapCatalogue.js';
import { getRequiredInstallCommands, listMotion3dCatalogue } from '../src/motion/motionAnd3dCatalogue.js';
import type { SlopFeatureVector } from '../src/types.js';

const mockSlop: SlopFeatureVector[] = [
  { slug: 's1', url: 'https://s1.test', category: 'saas', capturedAt: '2026-12-01', source: 'slop', features: ['gradient-text-h1', 'glow-blob', 'font-inter', 'eyebrow-pulsing-dot', 'generic-3-icon-cards'] },
  { slug: 's2', url: 'https://s2.test', category: 'saas', capturedAt: '2026-12-01', source: 'slop', features: ['gradient-text-h1', 'glow-blob', 'font-inter', 'eyebrow-pulsing-dot', 'generic-3-icon-cards'] },
  { slug: 's3', url: 'https://s3.test', category: 'ai', capturedAt: '2026-12-01', source: 'slop', features: ['gradient-text-h1', 'glow-blob', 'font-inter'] },
];

const mockHuman: SlopFeatureVector[] = [
  { slug: 'h1', url: 'https://h1.test', category: 'saas', capturedAt: '2026-12-01', source: 'human', features: ['font-inter', 'scroll-choreography'] },
  { slug: 'h2', url: 'https://h2.test', category: 'studio', capturedAt: '2026-12-01', source: 'human', features: ['font-inter', 'webgl-scene'] },
  { slug: 'h3', url: 'https://h3.test', category: 'editorial', capturedAt: '2026-12-01', source: 'human', features: ['fluid-clamp-type'] },
];

test('contrastive lift separates true slop tells from normal web CSS', () => {
  const scores = computeContrastiveLift(mockSlop, mockHuman);
  const inter = scores.find((s) => s.feature === 'font-inter')!;
  const glow = scores.find((s) => s.feature === 'glow-blob')!;
  assert.ok(glow.lift > inter.lift * 10, `Expected glow-blob lift (${glow.lift}) >> font-inter lift (${inter.lift})`);
});

test('co-occurrence motif miner surfaces gradient-text-h1 + glow-blob combo', () => {
  const motifs = mineCooccurrenceMotifs(mockSlop, mockHuman, { minLift: 5, minSlopCount: 2 });
  assert.ok(motifs.some((m) => m.features.includes('glow-blob') && m.features.includes('gradient-text-h1')));
});

test('static auditor catches slop hero motif, hollow copy, emoji icon, and Lenis double-rAF', async () => {
  const sloppyCode = `
    const lenis = new Lenis({ lerp: 0.1 });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    export function Hero() {
      return (
        <section className="relative overflow-hidden">
          <div className="blur-3xl bg-purple-600/30" />
          <span className="rounded-full animate-pulse">New</span>
          <h1 className="bg-clip-text text-transparent from-purple-500 to-cyan-400">
            Revolutionize your workflow
          </h1>
          <button>🚀 Launch</button>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl">1</div>
            <div className="rounded-2xl">2</div>
            <div className="rounded-2xl">3</div>
          </div>
        </section>
      );
    }
  `;
  const report = await auditCodeContent({ code: sloppyCode, file: 'Hero.tsx' });
  assert.equal(report.passed, false);
  assert.ok(report.hardBlockCount >= 2, `Expected >= 2 hard-blocks, got ${report.hardBlockCount}`);
  assert.ok(report.issues.some((i) => i.ruleId === 'motif-purple-cyan-hero-slop'));
  assert.ok(report.issues.some((i) => i.ruleId === 'motion-lenis-double-raf'));
  assert.ok(report.issues.some((i) => i.ruleId === 'ast-hollow-ai-marketing-copy'));
});

test('calibration benchmark hits >= 0.85 TPR and <= 0.10 FPR on synthetic corpus', async () => {
  const report = await runCalibrationBenchmark({ slop: mockSlop, human: mockHuman });
  assert.equal(report.passed, true);
  assert.equal(report.truePositiveRate, 1);
  assert.equal(report.falsePositiveRate, 0);
});

test('static auditor ignores comments and respects gsap.matchMedia reduced-motion guard', async () => {
  const cleanCode = `
    // previously used blur-3xl purple glow and bg-clip-text text-transparent — removed!
    /* Revolutionize your workflow placeholder removed */
    export function MotionSection() {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to('.hero-img', { yPercent: 12, scrollTrigger: { trigger: '.hero', scrub: 0.9 } });
      });
      return <section className="overflow-clip"><img className="hero-img" src="/real.jpg" alt="Studio" /></section>;
    }
  `;
  const report = await auditCodeContent({ code: cleanCode, file: 'MotionSection.tsx' });
  assert.equal(report.passed, true);
  assert.equal(report.issues.length, 0, `Expected 0 issues, got: ${JSON.stringify(report.issues)}`);
});

test('blueprint engine synthesizes full design with WCAG contrast check and selection reasons', async () => {
  const bp = await generateDesignBlueprint({ brief: 'Luxury architectural hotel booking site with editorial imagery' });
  assert.ok(bp.vaultPoolSize >= 50, `Expected >= 50 vault entries, got ${bp.vaultPoolSize}`);
  assert.ok(bp.referencesSelected.length >= 1);
  assert.ok(typeof bp.referencesSelected[0].selectionReason === 'string');
  if (bp.designDirection.palette.fgBgContrastRatio !== null) {
    assert.ok(bp.designDirection.palette.fgBgContrastRatio >= 4.5);
  }
  assert.ok(bp.designDirection.typography.fluidRamp.heroDisplay.includes('clamp('));
  assert.ok(bp.designDirection.motionAndScrollCoupling.scrollCouplingChoreography.length >= 2);
  assert.ok(bp.assetPlan.openSource.length >= 2);
});

test('SiteCraft classifyScrollCoupling distinguishes parallax-lag, pinned-track, and scroll-exit', () => {
  const lag = classifyScrollCoupling({
    selector: 'img.hero',
    tag: 'img',
    ancestorOverflowHidden: true,
    hasStickyAncestor: false,
    samples: [
      { scrollY: 0, scrollPct: 0, rectTop: 200, rectHeight: 400, translateY: 0, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
      { scrollY: 200, scrollPct: 50, rectTop: 100, rectHeight: 400, translateY: 100, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
      { scrollY: 400, scrollPct: 100, rectTop: 0, rectHeight: 400, translateY: 200, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
    ],
  });
  assert.equal(lag.classification, 'parallax-lag');
  assert.equal(lag.velocityRatio, 0.5);

  const pinned = classifyScrollCoupling({
    selector: 'div.track',
    tag: 'div',
    ancestorOverflowHidden: false,
    hasStickyAncestor: true,
    samples: [
      { scrollY: 0, scrollPct: 0, rectTop: 0, rectHeight: 800, translateY: 0, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
      { scrollY: 300, scrollPct: 50, rectTop: 0, rectHeight: 800, translateY: -200, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
      { scrollY: 600, scrollPct: 100, rectTop: 0, rectHeight: 800, translateY: -400, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
    ],
  });
  assert.equal(pinned.classification, 'pinned-track');

  const exit = classifyScrollCoupling({
    selector: 'img.static',
    tag: 'img',
    ancestorOverflowHidden: false,
    hasStickyAncestor: false,
    samples: [
      { scrollY: 0, scrollPct: 0, rectTop: 500, rectHeight: 300, translateY: 0, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
      { scrollY: 200, scrollPct: 50, rectTop: 300, rectHeight: 300, translateY: 0, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
      { scrollY: 400, scrollPct: 100, rectTop: 100, rectHeight: 300, translateY: 0, scaleX: 1, scaleY: 1, opacity: 1, clipPath: 'none', filter: 'none' },
    ],
  });
  assert.equal(exit.classification, 'scroll-exit');
});

test('validateRuleRegex accepts clean patterns and rejects ReDoS nested quantifiers & syntax errors', () => {
  assert.doesNotThrow(() => validateRuleRegex('from-(purple|violet)-500\\s+to-cyan-400', 'i'));
  assert.throws(() => validateRuleRegex('(a+)+$', 'i'), /ReDoS/i);
  assert.throws(() => validateRuleRegex('[unclosed', 'i'));
});

test('motion assertions avoid false positives on unrelated ticker/prose and catch sticky + leak bugs', () => {
  // Clean: gsap.ticker.add does NOT call lenis.raf, prose mentions "sticky"
  const cleanTicker = `
    const lenis = new Lenis({ lerp: 0.1 });
    gsap.ticker.add(() => renderThreeScene());
    const note = "sticky notes";
    const box = <div className="overflow-hidden">{note}</div>;
  `;
  const cleanIssues = checkMotionFailureModes(cleanTicker, 'Clean.tsx');
  assert.equal(cleanIssues.length, 0, `Expected 0 issues, got: ${JSON.stringify(cleanIssues)}`);

  // Bad: sticky class + overflow-hidden + useLayoutEffect ScrollTrigger leak
  const badMotion = `
    useLayoutEffect(() => {
      gsap.from('.card', { y: 40, scrollTrigger: { trigger: '.card' } });
    }, []);
    return <div className="overflow-hidden"><header className="sticky top-0" /></div>;
  `;
  const badIssues = checkMotionFailureModes(badMotion, 'Bad.tsx');
  assert.ok(badIssues.some((i) => i.ruleId === 'motion-sticky-overflow-hidden'));
  assert.ok(badIssues.some((i) => i.ruleId === 'motion-scrolltrigger-leak'));
});

test('blueprint engine classifies architectural hotel as hospitality and honors explicit dark mode', async () => {
  const bp = await generateDesignBlueprint({ brief: 'Luxury architectural hotel booking website', mode: 'dark' });
  assert.equal(bp.targetCategory, 'hospitality');
  assert.equal(bp.designDirection.polarity, 'dark');
});

test('contrastive lift handles feature names containing + and missing category human baseline safely', () => {
  const s: SlopFeatureVector[] = [
    { slug: 's1', url: 'https://s1.test', category: 'healthcare', capturedAt: '2026-12-01', source: 'slop', features: ['a+b', 'c'] },
    { slug: 's2', url: 'https://s2.test', category: 'healthcare', capturedAt: '2026-12-01', source: 'slop', features: ['a+b', 'c'] },
  ];
  const h: SlopFeatureVector[] = [
    { slug: 'h1', url: 'https://h1.test', category: 'studio', capturedAt: '2026-12-01', source: 'human', features: ['d'] },
  ];
  const lift = computeContrastiveLift(s, h, 'healthcare');
  assert.equal(lift[0].confidence, 'low');
  const motifs = mineCooccurrenceMotifs(s, h, { scope: 'healthcare', minLift: 1, minSlopCount: 2 });
  assert.deepEqual(motifs[0].features, ['a+b', 'c']);
});

test('blueprint engine embeds empirical craft model, trained motion grammar, and learned lessons', async () => {
  const bp = await generateDesignBlueprint({ brief: 'Original creative WebGL studio site built from scratch' });
  assert.ok(bp.empiricalCraftModel.derivedFromSites >= 1);
  assert.ok(bp.empiricalCraftModel.scrollAndMotionPhysics.scrollTriggersAnalyzed >= 1);
  assert.ok(bp.empiricalCraftModel.scrollAndMotionPhysics.pluginCooccurrences.length >= 1);
  assert.ok(bp.empiricalCraftModel.perSiteStudies.length >= 1);
  assert.ok(bp.trainedMotionGrammar.topCubicBeziers.length >= 1);
  assert.ok(Array.isArray(bp.learnedLessons));
});

test('scoped craft model query does not overwrite global craft-model.json', async () => {
  const fsMod = await import('node:fs/promises');
  const globalModel = await buildEmpiricalCraftModel();
  assert.ok(globalModel.derivedFromSites >= 40, `Expected global >=40 sites, got ${globalModel.derivedFromSites}`);
  const scoped = await buildEmpiricalCraftModel('hospitality');
  assert.ok(scoped.derivedFromSites < globalModel.derivedFromSites);
  const persisted = JSON.parse(await fsMod.readFile('/home/boxd/.graple/craft-model.json', 'utf8'));
  assert.equal(persisted.derivedFromSites, globalModel.derivedFromSites);
});

test('vault library indexes full builds and multi-reference composer supports direct/combine/elevate', async () => {
  const lib = await compileVaultLibrary();
  assert.ok(lib.totalReferences >= 50, `Expected >=50 full references, got ${lib.totalReferences}`);
  assert.ok(lib.capabilityCounts['webgl'] > 0);
  assert.ok(lib.capabilityCounts['gsap'] > 0);

  const direct = await composeFromVaultLibrary({ brief: 'Luxury private jet charter', category: 'hospitality', strategy: 'direct' });
  assert.equal(direct.selections.hero.length, 1);
  assert.equal(direct.elevationKit, null);

  const elevated = await composeFromVaultLibrary({ brief: 'Luxury private jet charter', category: 'hospitality', strategy: 'elevate' });
  assert.ok(elevated.selections.hero.length >= 2);
  assert.ok(elevated.selections.motion.length >= 1);
  assert.ok(elevated.selections.webgl.length >= 1);
  assert.ok(elevated.elevationKit && elevated.elevationKit.recommendedEffects.length >= 4);

  assert.equal(CRAFT_EFFECT_PATTERNS.length, 61);
  assert.equal(CRAFT_DESIGN_PRINCIPLES.length, 19);
});

test('verifyPageLive catches live slop combo + sticky overflow bug and passes clean scroll-coupled page', async () => {
  const fsMod = await import('node:fs/promises');
  const os = await import('node:os');
  const path = await import('node:path');
  const tmpDir = await fsMod.mkdtemp(path.join(os.tmpdir(), 'graple-live-'));
  try {
    const slopPath = path.join(tmpDir, 'slop.html');
    await fsMod.writeFile(
      slopPath,
      `<!doctype html><html><head><title>Slop</title><style>
        body{margin:0} .blob{width:280px;height:280px;filter:blur(40px);background:#8b5cf6;position:absolute;top:0;left:0}
        h1{background:linear-gradient(90deg,#a855f7,#06b6d4);-webkit-background-clip:text;background-clip:text;color:transparent}
        .wrap{overflow:hidden;height:600px} .st{position:sticky;top:0}
        .tiny{font-size:11px;font-weight:200}
        .outer{border:1px solid #999;border-radius:16px;padding:16px;width:240px}
        .inner{border:1px solid #ccc;border-radius:12px;padding:12px;width:180px;height:60px}
      </style></head><body><div class="blob"></div><h1>Slop <em>hack</em></h1><div class="wrap"><div class="st">x</div></div><span class="tiny">hi</span><div class="outer"><div class="inner">nested</div></div></body></html>`
    );
    const badRes = await verifyPageLive({ url: `file://${slopPath}`, waitMs: 250, ignoreMode: true });
    assert.equal(badRes.passed, false);
    assert.equal(badRes.desktop.webglReady, true, 'Expected WebGL/SwiftShader enabled in Playwright');
    assert.ok(badRes.findings.some((f) => f.ruleId === 'live-motif-gradient-h1-blur-blob'));
    assert.ok(badRes.findings.some((f) => f.ruleId === 'live-h1-mixed-italic-serif'));
    assert.ok(badRes.findings.some((f) => f.ruleId === 'live-nested-rounded-cards'));
    assert.ok(badRes.findings.some((f) => f.ruleId === 'live-sticky-overflow-hidden'));
    assert.ok(badRes.findings.some((f) => f.ruleId === 'live-thin-small-text'));
    assert.ok(badRes.findings.some((f) => f.ruleId === 'live-missing-meta-og'));

    const cleanPath = path.join(tmpDir, 'clean.html');
    await fsMod.writeFile(
      cleanPath,
      `<!doctype html><html><head><title>Clean</title><meta name="description" content="Clean test"><meta property="og:image" content="x.jpg"><style>
        body{margin:0;overflow-x:clip} section{min-height:100svh;padding:32px} .p{will-change:transform}
      </style></head><body><main><section><h1>Quiet Craft</h1><a href="#more" style="display:inline-block;padding:12px 24px">Explore</a></section><section id="more"><div class="p" data-parallax>Move</div></section></main><script>
        window.addEventListener('scroll',()=>{document.querySelector('[data-parallax]').style.transform='translate3d(0,'+(window.scrollY*0.2)+'px,0)'});
      </script></body></html>`
    );
    const goodRes = await verifyPageLive({ url: `file://${cleanPath}`, waitMs: 250, ignoreMode: true });
    assert.equal(goodRes.passed, true);
    assert.equal(goodRes.findings.length, 0, `Expected 0 findings, got ${JSON.stringify(goodRes.findings)}`);
    assert.ok(goodRes.scrollMotion.elementsMutatedOnScroll >= 1);
  } finally {
    await fsMod.rm(tmpDir, { recursive: true, force: true });
  }
});

test('full GSAP v3.13+ catalogue exposes all 24 plugins, 20 core/utils methods, and vertical recommendations', () => {
  const full = listGsapCatalogue();
  assert.equal(full.totalPlugins, 24);
  assert.equal(full.coreMethods.length, 20);
  const split = searchGsapPlugin('autoSplit');
  assert.ok(split.some((p) => p.id === 'split-text'));
  const jetStack = recommendGsapStackForVertical('hospitality');
  assert.ok(jetStack.includes('scroll-trigger') && jetStack.includes('motion-path'));
});

test('motion & 3D catalogue exposes Lenis, Three.js, WebGL, R3F docs and auto-install commands', async () => {
  const all = listMotion3dCatalogue();
  assert.deepEqual(all.domains, ['lenis', 'threejs', 'webgl', 'r3f']);
  const cmds = getRequiredInstallCommands({ usesGsap: true, usesLenis: true, usesThreeOrR3f: true, framework: 'react' });
  assert.ok(cmds[0].includes('gsap') && cmds[0].includes('@gsap/react') && cmds[0].includes('lenis') && cmds[0].includes('@react-three/fiber'));
  const bp = await generateDesignBlueprint({ brief: 'Luxury jet charter WebGL site', requireWebgl: true });
  assert.ok(Array.isArray(bp.installCommands) && bp.installCommands[0].includes('gsap @gsap/react'));
});
