#!/usr/bin/env node
import { runCapture } from './capture/captureEngine.js';
import { runLiveInteractions } from './extractors/interactions.js';
import { mapSiteRoutes } from './extractors/mapSite.js';
import { checkFirstVisit, inspectSpacingLive } from './design/auditors.js';
import { extractOklchTokensFromUrlOrCss, findDesignSystems, previewDesignSystem, } from './design/designSystems.js';
import { searchSitecraftTools } from './design/studioTools.js';
import { compareVaultEntries, composeBlueprintFromVault, deleteVaultEntry, getVaultStats, ingestCaptureDirToVault, listVaultCategories, listVaultPreferences, loadVaultEntry, queryVaultPatterns, rebuildVaultIndex, searchVault, } from './vault/vaultEngine.js';
async function main() {
    const args = process.argv.slice(2);
    const cmd = args[0];
    const arg1 = args[1];
    if (!cmd || !arg1) {
        console.error('Usage: sitecraft <capture|profile|dom|design|animations|webgl|assets|map|interact|spacing|first-visit|oklch|find-system|preview-system|tools> <url|query|id> [--out <dir>] [--steps <n>] [--no-zip]');
        process.exit(1);
    }
    // Non-URL design subcommands
    if (cmd === 'find-system') {
        console.log(JSON.stringify(findDesignSystems(args.slice(1).join(' ')), null, 2));
        return;
    }
    if (cmd === 'preview-system') {
        console.log(JSON.stringify(await previewDesignSystem(arg1), null, 2));
        return;
    }
    if (cmd === 'tools') {
        console.log(JSON.stringify(searchSitecraftTools(args.slice(1).join(' '), 8), null, 2));
        return;
    }
    if (cmd === 'vault') {
        const sub = arg1;
        const rest = args.slice(2).join(' ').trim();
        if (sub === 'list') {
            console.log(JSON.stringify(await searchVault({ limit: 50 }), null, 2));
        }
        else if (sub === 'stats') {
            console.log(JSON.stringify(await getVaultStats(), null, 2));
        }
        else if (sub === 'categories') {
            console.log(JSON.stringify(await listVaultCategories(), null, 2));
        }
        else if (sub === 'prefs' || sub === 'preferences') {
            console.log(JSON.stringify(await listVaultPreferences({ category: rest || undefined }), null, 2));
        }
        else if (sub === 'search') {
            console.log(JSON.stringify(await searchVault({ query: rest, limit: 15 }), null, 2));
        }
        else if (sub === 'show' && rest) {
            console.log(JSON.stringify(await loadVaultEntry(rest), null, 2));
        }
        else if (sub === 'patterns' && rest) {
            console.log(JSON.stringify(await queryVaultPatterns({ category: rest }), null, 2));
        }
        else if (sub === 'compare' && args.length >= 4) {
            console.log(JSON.stringify(await compareVaultEntries(args.slice(2)), null, 2));
        }
        else if (sub === 'delete' && rest) {
            console.log(JSON.stringify(await deleteVaultEntry(rest), null, 2));
        }
        else if (sub === 'ingest' && rest) {
            console.log(JSON.stringify(await ingestCaptureDirToVault({ captureDir: rest }), null, 2));
        }
        else if (sub === 'compose' && rest) {
            console.log(JSON.stringify(await composeBlueprintFromVault({ brief: rest }), null, 2));
        }
        else if (sub === 'reindex') {
            console.log(JSON.stringify(await rebuildVaultIndex(), null, 2));
        }
        else {
            console.error('Usage: sitecraft vault <list|stats|categories|prefs [cat]|search <q>|show <slug>|patterns <cat>|compare <s1> <s2>|ingest <dir>|compose <brief>|reindex|delete <slug>>');
            process.exit(1);
        }
        return;
    }
    const url = arg1;
    if (!/^https?:\/\//i.test(url)) {
        console.error(`Command '${cmd}' requires a valid http(s):// URL.`);
        process.exit(1);
    }
    let outDir;
    let scrollSteps = 6;
    let includeZip = true;
    for (let i = 2; i < args.length; i++) {
        if (args[i] === '--out' && args[i + 1]) {
            outDir = args[++i];
        }
        else if (args[i] === '--steps' && args[i + 1]) {
            scrollSteps = Math.max(1, parseInt(args[++i], 10) || 6);
        }
        else if (args[i] === '--no-zip') {
            includeZip = false;
        }
    }
    if (cmd === 'spacing') {
        console.log(JSON.stringify(await inspectSpacingLive({ url }), null, 2));
        return;
    }
    if (cmd === 'first-visit') {
        console.log(JSON.stringify(await checkFirstVisit({ url }), null, 2));
        return;
    }
    if (cmd === 'oklch') {
        console.log(JSON.stringify(await extractOklchTokensFromUrlOrCss({ url }), null, 2));
        return;
    }
    if (cmd === 'map') {
        console.log(JSON.stringify(await mapSiteRoutes(url), null, 2));
        return;
    }
    if (cmd === 'interact') {
        const res = await runLiveInteractions({
            url,
            outDir,
            actions: [
                { action: 'move_mouse', x: 720, y: 450, capture_screenshot: true },
                { action: 'scroll', y: 900, capture_screenshot: true },
            ],
        });
        console.log(JSON.stringify(res, null, 2));
        return;
    }
    const narrowMap = {
        profile: { assets: false, coverage: false, designSystem: false, dom: true, webgl: false, animations: true, scrollMotion: false, interactions: false, responsive: false, sourceMaps: false, screenshots: false, zip: false },
        dom: { assets: false, coverage: false, designSystem: false, dom: true, webgl: false, animations: false, scrollMotion: false, interactions: false, responsive: false, sourceMaps: false, screenshots: false, zip: false },
        design: { assets: false, coverage: false, designSystem: true, dom: false, webgl: false, animations: false, scrollMotion: false, interactions: false, responsive: false, sourceMaps: false, screenshots: false, zip: false },
        animations: { assets: false, coverage: false, designSystem: false, dom: false, webgl: false, animations: true, scrollMotion: true, interactions: true, responsive: false, sourceMaps: false, screenshots: false, zip: false },
        webgl: { assets: false, coverage: false, designSystem: false, dom: false, webgl: true, animations: false, scrollMotion: false, interactions: false, responsive: false, sourceMaps: false, screenshots: false, zip: false },
        assets: { assets: true, coverage: false, designSystem: false, dom: false, webgl: false, animations: false, scrollMotion: false, interactions: false, responsive: false, sourceMaps: false, screenshots: false, zip: false },
    };
    const modes = narrowMap[cmd] || { zip: includeZip };
    const res = await runCapture({ url, outDir, scrollSteps, modes });
    if (cmd === 'profile')
        console.log(JSON.stringify(res.profile, null, 2));
    else if (cmd === 'dom')
        console.log(JSON.stringify(res.dom, null, 2));
    else if (cmd === 'design')
        console.log(JSON.stringify(res.designSystem, null, 2));
    else if (cmd === 'animations')
        console.log(JSON.stringify({ animations: res.animations, interactionStates: res.interactionStates, motionFrames: res.motionFrames }, null, 2));
    else if (cmd === 'webgl')
        console.log(JSON.stringify(res.webgl, null, 2));
    else if (cmd === 'assets')
        console.log(JSON.stringify({ outDir: res.outDir, assets: res.assets }, null, 2));
    else {
        console.log(JSON.stringify({
            jobId: res.jobId,
            url: res.url,
            title: res.title,
            outDir: res.outDir,
            briefPath: res.briefPath,
            zipPath: res.zipPath,
            gltfPath: res.gltfPath,
            assetsCount: res.assets.length,
            shadersCount: res.webgl?.shaders.length ?? 0,
            activeShadersCount: res.webgl?.shaders.filter((s) => s.usedInActiveProgram).length ?? 0,
            customShadersCount: res.webgl?.shaders.filter((s) => s.isCustomShader).length ?? 0,
            sceneGraphsCount: res.webgl?.sceneGraphs.length ?? 0,
            uniformsCount: res.webgl?.uniforms.length ?? 0,
            interactionStatesCount: res.interactionStates?.length ?? 0,
            responsiveViewports: res.responsive?.map((r) => `${r.width}x${r.height}`) ?? [],
            motionFramesCount: res.motionFrames.length,
            libraries: res.profile.libraries,
            limitations: res.limitations,
        }, null, 2));
    }
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
