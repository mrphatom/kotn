#!/usr/bin/env node
import fs from 'node:fs/promises';
import { listAllFreeLibraries } from './assets/sourceRouter.js';
import { verifyPageLive } from './audit/liveVerifier.js';
import { auditCodeContent } from './audit/staticAuditor.js';
import { captureReferenceViaSitecraft, getSitecraftVaultStats, syncSitecraftVault } from './bridge/sitecraftBridge.js';
import { runCalibrationBenchmark } from './calibration/benchmark.js';
import { loadHumanCorpusFromSiteCraft, loadSlopCorpus, saveSlopEntry } from './corpus/ingest.js';
import { generateDesignBlueprint } from './design/blueprintEngine.js';
import { getCraftModel } from './design/craftPlaybook.js';
import { compileVaultDesignDNA, loadCompiledDesignDNA } from './design/dnaCompiler.js';
import { CRAFT_DESIGN_PRINCIPLES, CRAFT_EFFECT_PATTERNS } from './design/effectPatterns.js';
import { compileSystemBrain, loadSystemBrain } from './design/systemBrain.js';
import { compileVaultLibrary, composeFromVaultLibrary, getVaultReferenceFull, loadVaultLibrary } from './design/vaultLibrary.js';
import { getRelevantLessons, loadLessons, recordLesson } from './learning/selfLearner.js';
import { listGsapCatalogue, searchGsapPlugin } from './motion/gsapCatalogue.js';
import { installStackForProject, listMotion3dCatalogue } from './motion/motionAnd3dCatalogue.js';
import { initLedger, loadConflicts, loadRules, promoteStagedRule, upsertRuleWithPrecedence } from './ledger/precedenceLedger.js';
import { GRAPLE_MODE_PATH, GRAPLE_ROOT } from './paths.js';
import { computeContrastiveLift, mineCooccurrenceMotifs } from './scoring/contrastiveLift.js';
import { ingestSkillIntoLedger } from './skills/ingestSkill.js';
async function main() {
    const args = process.argv.slice(2);
    const cmd = args[0] || 'help';
    await initLedger();
    if (cmd === 'blueprint') {
        const brief = args.slice(1).join(' ').trim();
        if (!brief) {
            console.error('Usage: graple blueprint <brief>');
            process.exit(1);
        }
        console.log(JSON.stringify(await generateDesignBlueprint({ brief }), null, 2));
        return;
    }
    if (cmd === 'ingest-skill') {
        const [skillName, skillPath] = args.slice(1);
        if (!skillName || !skillPath) {
            console.error('Usage: graple ingest-skill <name> <path>');
            process.exit(1);
        }
        console.log(JSON.stringify(await ingestSkillIntoLedger({ skillName, skillPath }), null, 2));
        return;
    }
    if (cmd === 'audit') {
        const file = args[1];
        if (!file) {
            console.error('Usage: graple audit <file>');
            process.exit(1);
        }
        const code = await fs.readFile(file, 'utf8');
        const result = await auditCodeContent({ code, file });
        console.log(JSON.stringify(result, null, 2));
        if (!result.passed)
            process.exit(2);
        return;
    }
    if (cmd === 'verify') {
        const url = args[1];
        if (!url) {
            console.error('Usage: graple verify <url-or-file://>');
            process.exit(1);
        }
        const result = await verifyPageLive({ url });
        console.log(JSON.stringify(result, null, 2));
        if (!result.passed)
            process.exit(2);
        return;
    }
    if (cmd === 'lift') {
        const slop = await loadSlopCorpus();
        const human = await loadHumanCorpusFromSiteCraft();
        console.log(JSON.stringify({
            slopCount: slop.length,
            humanCount: human.length,
            topLift: computeContrastiveLift(slop, human).slice(0, 20),
            topMotifs: mineCooccurrenceMotifs(slop, human).slice(0, 15),
        }, null, 2));
        return;
    }
    if (cmd === 'calibrate') {
        const slop = await loadSlopCorpus();
        const human = await loadHumanCorpusFromSiteCraft();
        console.log(JSON.stringify(await runCalibrationBenchmark({ slop, human }), null, 2));
        return;
    }
    if (cmd === 'ledger') {
        const sub = args[1] || 'list';
        if (sub === 'conflicts') {
            console.log(JSON.stringify(await loadConflicts(), null, 2));
            return;
        }
        if (sub === 'promote' && args[2]) {
            console.log(JSON.stringify(await promoteStagedRule(args[2]), null, 2));
            return;
        }
        console.log(JSON.stringify(await loadRules(), null, 2));
        return;
    }
    if (cmd === 'mode') {
        const next = args[1];
        await fs.mkdir(GRAPLE_ROOT, { recursive: true });
        if (next !== undefined) {
            if (next !== 'clone' && next !== 'mirror' && next !== 'original' && next !== 'redesign') {
                console.error(`Invalid mode '${next}'. Expected one of: original, redesign, clone, mirror.`);
                process.exit(1);
            }
            await fs.writeFile(GRAPLE_MODE_PATH, JSON.stringify({ mode: next, updatedAt: new Date().toISOString() }, null, 2));
            console.log(JSON.stringify({ mode: next }));
            return;
        }
        const raw = await fs.readFile(GRAPLE_MODE_PATH, 'utf8').catch(() => '{"mode":"original"}');
        console.log(raw);
        return;
    }
    if (cmd === 'stage-rule') {
        const [id, title, regex] = args.slice(1);
        if (!id || !title || !regex) {
            console.error('Usage: graple stage-rule <id> <title> <regex>');
            process.exit(1);
        }
        console.log(JSON.stringify(await upsertRuleWithPrecedence({
            id,
            title,
            description: title,
            status: 'staging',
            severity: 'warn',
            detector: { kind: 'ast', spec: { regex, flags: 'i', message: title } },
            scopes: ['global'],
            sources: [{ name: 'web-catcher', origin: 'web', ref: 'cli-stage' }],
            updatedAt: new Date().toISOString(),
        }), null, 2));
        return;
    }
    if (cmd === 'add-slop') {
        const [url, category, ...features] = args.slice(1);
        if (!url || !category || features.length === 0) {
            console.error('Usage: graple add-slop <url> <category> <feature1> [feature2 ...]');
            process.exit(1);
        }
        console.log(JSON.stringify(await saveSlopEntry({
            url,
            category,
            features,
            capturedAt: new Date().toISOString(),
        }), null, 2));
        return;
    }
    if (cmd === 'compile-dna') {
        const dna = await compileVaultDesignDNA();
        console.log(JSON.stringify({
            totalSites: dna.totalSites,
            categories: Object.keys(dna.byCategory).length,
            globalStats: dna.globalStats,
            sampleSecrets: dna.sites.slice(0, 6).map((s) => ({ slug: s.slug, secret: s.designSecret })),
        }, null, 2));
        return;
    }
    if (cmd === 'dna') {
        const cat = args[1];
        const dna = (await loadCompiledDesignDNA()) || (await compileVaultDesignDNA());
        if (cat && dna.byCategory[cat]) {
            console.log(JSON.stringify({ category: cat, playbook: dna.byCategory[cat], sites: dna.sites.filter((s) => s.category === cat).map((s) => ({ slug: s.slug, secret: s.designSecret })) }, null, 2));
            return;
        }
        console.log(JSON.stringify({ compiledAt: dna.compiledAt, totalSites: dna.totalSites, globalStats: dna.globalStats, categories: Object.keys(dna.byCategory) }, null, 2));
        return;
    }
    if (cmd === 'train' || cmd === 'compile-brain') {
        const brain = await compileSystemBrain();
        console.log(JSON.stringify({
            compiledAt: brain.compiledAt,
            totals: brain.totals,
            scrollTriggerKinds: Object.fromEntries(Object.entries(brain.motionGrammar.scrollTriggerByKind).map(([k, v]) => [k, v.count])),
            topStartAnchors: brain.motionGrammar.topStartAnchors.slice(0, 5),
            topEndAnchors: brain.motionGrammar.topEndAnchors.slice(0, 5),
            topToggleActions: brain.motionGrammar.topToggleActions.slice(0, 4),
            topCubicBeziers: brain.microInteractionGrammar.topCubicBeziers.slice(0, 5),
            topUniforms: brain.webglGrammar.topUniforms.slice(0, 8),
            sectionHeightStats: brain.layoutGrammar.sectionHeightStats,
        }, null, 2));
        return;
    }
    if (cmd === 'brain') {
        const cat = args[1];
        const brain = (await loadSystemBrain()) || (await compileSystemBrain());
        if (cat && brain.byCategory[cat]) {
            console.log(JSON.stringify({ category: cat, grammar: brain.byCategory[cat] }, null, 2));
            return;
        }
        console.log(JSON.stringify({ compiledAt: brain.compiledAt, totals: brain.totals, categories: Object.keys(brain.byCategory), motionGrammar: brain.motionGrammar, microInteractionGrammar: brain.microInteractionGrammar, webglGrammar: brain.webglGrammar }, null, 2));
        return;
    }
    if (cmd === 'learn') {
        const [lesson, fix, areaArg, scopeArg] = args.slice(1);
        if (!lesson || !fix) {
            console.error('Usage: graple learn "<lesson>" "<fix>" [area] [scope]');
            process.exit(1);
        }
        console.log(JSON.stringify(await recordLesson({
            lesson,
            fix,
            area: areaArg || 'general',
            scopes: scopeArg ? [scopeArg] : ['global'],
            origin: 'user-correction',
        }), null, 2));
        return;
    }
    if (cmd === 'lessons') {
        const scopeArg = args[1];
        const items = scopeArg ? await getRelevantLessons(scopeArg) : await loadLessons();
        console.log(JSON.stringify({ totalLessons: items.length, lessons: items }, null, 2));
        return;
    }
    if (cmd === 'craft') {
        const domain = args[1];
        const scope = args[2];
        console.log(JSON.stringify(await getCraftModel(domain, scope), null, 2));
        return;
    }
    if (cmd === 'library') {
        const slug = args[1];
        if (slug === 'compile' || slug === 'rebuild') {
            const lib = await compileVaultLibrary();
            console.log(JSON.stringify({ compiledAt: lib.compiledAt, totalReferences: lib.totalReferences, capabilityCounts: lib.capabilityCounts }, null, 2));
            return;
        }
        if (slug) {
            const rec = await getVaultReferenceFull(slug);
            if (!rec) {
                console.error(`Vault reference '${slug}' not found.`);
                process.exit(1);
            }
            console.log(JSON.stringify(rec, null, 2));
            return;
        }
        const lib = await loadVaultLibrary();
        console.log(JSON.stringify({
            compiledAt: lib.compiledAt,
            totalReferences: lib.totalReferences,
            capabilityCounts: lib.capabilityCounts,
            references: lib.references.map((r) => ({ slug: r.slug, category: r.category, rating: r.rating, mode: r.mode, hero: r.pagesAndSections.heroPattern, capabilities: r.capabilities })),
        }, null, 2));
        return;
    }
    if (cmd === 'compose') {
        let strategy = 'elevate';
        const stratIdx = args.indexOf('--strategy');
        if (stratIdx !== -1 && args[stratIdx + 1]) {
            const s = args[stratIdx + 1];
            if (s === 'direct' || s === 'combine' || s === 'elevate')
                strategy = s;
        }
        const briefParts = args.slice(1).filter((a, i, arr) => a !== '--strategy' && arr[i - 1] !== '--strategy');
        const brief = briefParts.join(' ').trim();
        if (!brief) {
            console.error('Usage: graple compose "<brief>" [--strategy direct|combine|elevate]');
            process.exit(1);
        }
        console.log(JSON.stringify(await composeFromVaultLibrary({ brief, strategy }), null, 2));
        return;
    }
    if (cmd === 'gsap') {
        const sub = args[1];
        if (sub === 'search' && args[2]) {
            console.log(JSON.stringify(searchGsapPlugin(args.slice(2).join(' ')), null, 2));
            return;
        }
        const validCats = ['scroll', 'svg', 'ui-interaction', 'text', 'easing', 'physics', 'devtools-canvas', 'react'];
        if (sub && validCats.includes(sub)) {
            console.log(JSON.stringify(listGsapCatalogue(sub), null, 2));
            return;
        }
        console.log(JSON.stringify(listGsapCatalogue(), null, 2));
        return;
    }
    if (cmd === 'stack') {
        const domain = args[1];
        console.log(JSON.stringify(listMotion3dCatalogue(domain), null, 2));
        return;
    }
    if (cmd === 'install') {
        const bundle = (args[1] || 'gsap');
        const projectDir = args[2] || process.cwd();
        if (!['gsap', 'lenis', 'three', 'r3f', 'all'].includes(bundle)) {
            console.error('Usage: graple install <gsap|lenis|three|r3f|all> [projectDir]');
            process.exit(1);
        }
        console.log(JSON.stringify(await installStackForProject({ projectDir, bundle }), null, 2));
        return;
    }
    if (cmd === 'effects') {
        console.log(JSON.stringify({ totalEffects: CRAFT_EFFECT_PATTERNS.length, totalPrinciples: CRAFT_DESIGN_PRINCIPLES.length, effects: CRAFT_EFFECT_PATTERNS, principles: CRAFT_DESIGN_PRINCIPLES }, null, 2));
        return;
    }
    if (cmd === 'libraries') {
        const libs = listAllFreeLibraries();
        console.log(JSON.stringify({ totalLibraries: libs.length, libraries: libs }, null, 2));
        return;
    }
    if (cmd === 'sync') {
        const reindex = await syncSitecraftVault();
        const stats = await getSitecraftVaultStats();
        console.log(JSON.stringify({ reindex, stats }, null, 2));
        return;
    }
    if (cmd === 'capture') {
        const url = args[1];
        if (!url) {
            console.error('Usage: graple capture <https://example.com>');
            process.exit(1);
        }
        console.log(JSON.stringify(await captureReferenceViaSitecraft(url), null, 2));
        return;
    }
    console.log('Graple Engine CLI\nCommands:\n  blueprint <brief>\n  compose "<brief>" [--strategy direct|combine|elevate]\n  library [compile|<slug>]\n  gsap [category|search <q>]\n  stack [lenis|threejs|webgl|r3f]\n  install <gsap|lenis|three|r3f|all> [projectDir]\n  verify <url-or-file://>\n  craft [domain]\n  learn "<lesson>" "<fix>" [area] [scope]\n  lessons [scope]\n  train\n  brain [category]\n  sync\n  capture <url>\n  compile-dna\n  dna [category]\n  effects\n  libraries\n  ingest-skill <name> <path>\n  audit <file>\n  lift\n  calibrate\n  ledger [list|conflicts|promote <id>]\n  mode [original|redesign|clone|mirror]\n  stage-rule <id> <title> <regex>\n  add-slop <url> <category> <features...>');
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
