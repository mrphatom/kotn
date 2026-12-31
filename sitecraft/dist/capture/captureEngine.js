import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import { getBrowserInitScript } from '../hooks/browserHooks.js';
import { extractDesignSystem } from '../extractors/designSystem.js';
import { extractDomReport } from '../extractors/dom.js';
import { extractAnimationsAndProbeScroll } from '../extractors/animationsAndWebgl.js';
import { extractDeepWebGL } from '../extractors/webglDeep.js';
import { analyzeBundleMotionAndShaders } from '../extractors/bundleForensics.js';
import { probeHoverStates } from '../extractors/interactions.js';
import { captureResponsiveLadder } from '../extractors/responsive.js';
import { ocrImage } from '../extractors/mediaAndOcr.js';
import { saveJobResult } from '../utils/cache.js';
import { recordCaptureToVault } from '../vault/vaultEngine.js';
const execFileAsync = promisify(execFile);
const __captureDir = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_AND_OCR_DIST = path.resolve(__captureDir, '..', 'extractors', 'mediaAndOcr.js');
function classifyAsset(url, contentType) {
    const lower = url.toLowerCase();
    if (/\.(woff2?|ttf|otf|eot)(\?|$)/.test(lower) || /font/.test(contentType))
        return 'font';
    if (/\.(glb|gltf|hdr|exr|bin|obj)(\?|$)/.test(lower))
        return 'model';
    if (/\.(mp4|webm|mov|mp3|wav|ogg)(\?|$)/.test(lower) || /video|audio/.test(contentType))
        return 'media';
    if (/\.(png|jpe?g|webp|avif|gif|svg|ico)(\?|$)/.test(lower) || /image/.test(contentType))
        return 'image';
    if (/\.css(\?|$)/.test(lower) || /text\/css/.test(contentType))
        return 'style';
    if (/\.m?js(\?|$)/.test(lower) || /javascript/.test(contentType))
        return 'script';
    return 'other';
}
function safeFilename(urlStr, fallbackExt = '') {
    try {
        const u = new URL(urlStr);
        const base = path.basename(u.pathname) || 'index';
        const clean = base.replace(/[^a-zA-Z0-9._-]/g, '_');
        if (path.extname(clean))
            return clean.slice(0, 96);
        return `${clean.slice(0, 80)}${fallbackExt}`;
    }
    catch {
        return `asset_${Date.now()}${fallbackExt}`;
    }
}
async function waitForPreloaderToSettle(page, maxWaitMs = 4000) {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
        const hasBlockingOverlay = await page.evaluate(() => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            for (const el of Array.from(document.querySelectorAll('div, section'))) {
                const cs = getComputedStyle(el);
                if (cs.position !== 'fixed')
                    continue;
                const z = parseInt(cs.zIndex, 10);
                if (Number.isNaN(z) || z < 999)
                    continue;
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1)
                    continue;
                const r = el.getBoundingClientRect();
                if (r.width >= vw * 0.9 && r.height >= vh * 0.9)
                    return true;
            }
            return false;
        });
        if (!hasBlockingOverlay)
            break;
        await page.waitForTimeout(350);
    }
}
/**
 * Deterministic zero-dependency zip archive via Python 3 stdlib `zipfile`.
 */
async function createZipArchive(sourceDir, zipPath) {
    const py = `
import os, sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
dst_name = os.path.basename(dst)
with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, _, files in os.walk(src):
        for f in files:
            if root == src and f == dst_name:
                continue
            full = os.path.join(root, f)
            zf.write(full, os.path.relpath(full, src))
`;
    await execFileAsync('python3', ['-c', py, sourceDir, zipPath]);
}
function buildPlaywrightVerifyScript(origDesktopRel, origMobileRel) {
    return `#!/usr/bin/env node
/**
 * Auto-generated SiteCraft Native Playwright Verification Script.
 * Usage: node verify_rebuild.mjs http://localhost:5173
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { compareScreenshots } from '${MEDIA_AND_OCR_DIST.replace(/\\/g, '/')}';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const targetUrl = process.argv[2];
if (!targetUrl) {
  console.error('Usage: node verify_rebuild.mjs <http://localhost:PORT>');
  process.exit(1);
}

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const errors = [];
const failed = [];

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => failed.push(r.url()));

  await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const rebuildDesktop = path.join(__dirname, 'screenshots', 'rebuild-desktop.png');
  await page.screenshot({ path: rebuildDesktop, fullPage: false });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(700);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const rebuildMobile = path.join(__dirname, 'screenshots', 'rebuild-mobile.png');
  await page.screenshot({ path: rebuildMobile, fullPage: false });

  const deskDiff = await compareScreenshots({
    before_url: path.join(__dirname, '${origDesktopRel}'),
    after_url: rebuildDesktop,
    out_path: path.join(__dirname, 'screenshots', 'diff-desktop.png'),
  });
  const mobDiff = await compareScreenshots({
    before_url: path.join(__dirname, '${origMobileRel}'),
    after_url: rebuildMobile,
    out_path: path.join(__dirname, 'screenshots', 'diff-mobile.png'),
  });

  console.log(JSON.stringify({
    targetUrl,
    consoleErrors: errors,
    failedRequests: failed,
    mobileOverflow,
    desktopSimilarityPct: deskDiff.similarityPercent,
    mobileSimilarityPct: mobDiff.similarityPercent,
    diffDesktopPng: deskDiff.diffImagePath,
    diffMobilePng: mobDiff.diffImagePath,
  }, null, 2));
} finally {
  await browser.close();
}
`;
}
function buildMarkdownBrief(result, extras) {
    const { url, title, profile, dom, designSystem, animations, interactionStates, responsive, webgl, assets, sourceMapFiles, screenshots, motionFrames, limitations, } = result;
    const lines = [];
    lines.push(`# SiteCraft v4.2 Rebuild Brief: ${title || url}`);
    lines.push('');
    lines.push(`- **Job ID:** \`${extras.jobId}\``);
    lines.push(`- **Source URL:** ${url}`);
    lines.push(`- **Word Count:** ${profile.wordCount} | **Scroll Height:** ${profile.scrollHeight}px`);
    lines.push(`- **Detected Stack:** ${profile.libraries.join(', ') || 'Vanilla / Custom'}`);
    if (profile.frameworkPayloads.length > 0) {
        lines.push(`- **Framework Payloads:** ${profile.frameworkPayloads.join(', ')}`);
    }
    lines.push(`- **Canvases:** ${profile.canvasCount} | **Inline SVGs:** ${profile.svgCount} | **Videos:** ${profile.videoCount}`);
    lines.push('');
    lines.push('## Recommended Rebuild Order');
    lines.push('1. **Design Tokens** (`analysis/design-tokens.json`) -> `:root` variables, palette, typography, spacing, radii.');
    lines.push('2. **DOM Skeleton** (`original/rendered.html`) -> semantic landmarks, headings, inline SVGs.');
    lines.push('3. **Applied CSS & Responsive** (`styles/used.css` + `analysis/responsive.json` + dark mode).');
    lines.push('4. **Assets & Fonts** (`assets/`, `fonts/`, `models/`, `analysis/manifest.json`) — check license warnings.');
    lines.push('5. **Motion & Interactions** (`analysis/bundle-forensics.json`, `analysis/scroll-motion.json`, `analysis/raf-timing.json`, `analysis/interaction-states.json`, `motion-frames/`).');
    lines.push('6. **WebGL & 3D** (`analysis/webgl.json`, `analysis/scene-graph.json`, `models/scene/scene.gltf`, `shaders/*.glsl`, `screenshots/webgl-canvas-*.png`).');
    lines.push('7. **Playwright Verification** -> run `node verify_rebuild.mjs <local_url>` or `sitecraft_playwright_open/exec` + `sitecraft_compare_screenshots`.');
    lines.push('');
    if (designSystem) {
        lines.push('## 1. Design System Tokens');
        const varKeys = Object.keys(designSystem.cssVariables);
        if (varKeys.length > 0) {
            lines.push(`- **CSS Custom Properties (\`:root\`):** ${varKeys.length} extracted`);
            for (const k of varKeys.slice(0, 14)) {
                lines.push(`  - \`${k}: ${designSystem.cssVariables[k]}\``);
            }
        }
        if (designSystem.fonts.licensedHostWarnings.length > 0) {
            lines.push('### Font License Warnings');
            for (const w of designSystem.fonts.licensedHostWarnings)
                lines.push(`- WARNING: ${w}`);
        }
        lines.push('');
        lines.push('### Top Observed Colors');
        lines.push('| Hex | Roles | Occurrences |');
        lines.push('| --- | --- | --- |');
        for (const c of designSystem.colors.slice(0, 14)) {
            lines.push(`| \`${c.hex}\` | ${c.roles.join(', ')} | ${c.count} |`);
        }
        lines.push('');
        lines.push('### Typography Scale');
        lines.push('| Tag | Font Family | Size | Weight | Line Height | Letter Spacing | Sample |');
        lines.push('| --- | --- | --- | --- | --- | --- | --- |');
        for (const t of designSystem.fonts.scale.slice(0, 14)) {
            lines.push(`| \`${t.tag}\` | ${t.fontFamily.split(',')[0]} | ${t.fontSize} | ${t.fontWeight} | ${t.lineHeight} | ${t.letterSpacing} | ${t.sample.replace(/\|/g, '\\|')} |`);
        }
        lines.push('');
        if (designSystem.radii.length > 0) {
            lines.push(`- **Border Radii:** ${designSystem.radii.slice(0, 8).map((r) => `\`${r.value}\` (${r.count})`).join(', ')}`);
        }
        if (designSystem.easingsAndDurations.easings.length > 0) {
            lines.push(`- **CSS Easings:** ${designSystem.easingsAndDurations.easings.slice(0, 6).map((e) => `\`${e.value}\``).join(', ')}`);
            lines.push(`- **CSS Durations:** ${designSystem.easingsAndDurations.durations.slice(0, 6).map((d) => `\`${d.value}\``).join(', ')}`);
        }
        lines.push('');
        lines.push('## 2. Layout Sections');
        for (const sec of designSystem.layoutSections) {
            lines.push(`- **[${sec.index}] \`<${sec.tag}>\`** ${sec.id ? `#${sec.id}` : ''} — \`${sec.rect.width}x${sec.rect.height}\` @ \`y=${sec.rect.y}px\` (${sec.display}, ${sec.position}) ${sec.heading ? `— **"${sec.heading}"**` : ''}`);
        }
        lines.push('');
    }
    if (dom) {
        lines.push('## 3. DOM & SVG Summary');
        lines.push(`- **Headings:** ${dom.headings.length} | **Internal Links:** ${dom.links.internal.length} | **Forms:** ${dom.forms.length} | **Inline SVGs:** ${dom.inlineSvgs.length}`);
        for (const h of dom.headings.slice(0, 12))
            lines.push(`  - H${h.level}: "${h.text}"`);
        lines.push('');
    }
    if (animations || extras.bundleForensics) {
        lines.push('## 4. Animations, GSAP, Lenis, Bundle Forensics & rAF Timing');
        if (animations) {
            lines.push(`- **Lenis Smooth Scroll:** ${animations.lenis.detected ? 'Detected' : 'Not detected'}${animations.lenis.options ? ` (\`${JSON.stringify(animations.lenis.options)}\`)` : ''}`);
            lines.push(`- **Runtime GSAP Calls:** ${animations.gsapCalls.length} | **ScrollTriggers:** ${animations.scrollTriggers.length} | **Pin Spacers:** ${animations.pinSpacerCount}`);
            lines.push(`- **CSS @keyframes:** ${animations.keyframes.map((k) => `\`${k.name}\``).join(', ') || 'None'}`);
            lines.push(`- **rAF Live Animated Tracks (during wheel scroll):** ${extras.rafTracks.length} (see \`analysis/raf-timing.json\`)`);
        }
        if (extras.bundleForensics) {
            const bf = extras.bundleForensics;
            lines.push(`- **Bundle GSAP Plugins:** ${bf.gsapPluginsDetected.join(', ') || 'None'}`);
            lines.push(`- **Bundle GSAP Easings:** ${bf.gsapEasings.slice(0, 14).map((e) => `\`${e}\``).join(', ') || 'None'}`);
            lines.push(`- **Bundle GSAP Durations (s):** ${bf.gsapDurations.slice(0, 14).join(', ') || 'None'}`);
            if (bf.scrollTriggerConfigs.length > 0) {
                lines.push(`- **Extracted ScrollTrigger Configs:**`);
                for (const c of bf.scrollTriggerConfigs.slice(0, 8))
                    lines.push(`  - \`${c}\``);
            }
            if (bf.postProcessingPasses.length > 0) {
                lines.push(`- **Post-Processing Passes Detected:** ${bf.postProcessingPasses.join(', ')}`);
            }
        }
        if (animations) {
            lines.push('### Scroll-Motion Diffs');
            for (const step of animations.scrollMotionDiffs) {
                lines.push(`- **${step.scrollPct}% (y=${step.scrollY}px):** ${step.changedCount} tracked nodes changed`);
                for (const s of step.samples.slice(0, 4)) {
                    lines.push(`  - \`${s.selector}\`: opacity \`${s.opacityBefore} -> ${s.opacityAfter}\`, transform \`${s.transformBefore} -> ${s.transformAfter}\``);
                }
            }
        }
        lines.push('');
    }
    if (interactionStates && interactionStates.length > 0) {
        lines.push('## 5. Hover / Interaction States');
        for (const st of interactionStates.slice(0, 10)) {
            const diffs = Object.entries(st.changes)
                .map(([k, v]) => `${k}: ${v.before} -> ${v.after}`)
                .join('; ');
            lines.push(`- **\`${st.selector}\`** ("${st.text}") cursor=\`${st.cursor}\` transition=\`${st.transition}\`${diffs ? ` — ${diffs}` : ''}`);
        }
        lines.push('');
    }
    if (extras.pageTransition) {
        lines.push('## 6. Route / Page Transition');
        lines.push(`- \`${JSON.stringify(extras.pageTransition)}\``);
        lines.push('');
    }
    if (responsive && responsive.length > 0) {
        lines.push('## 7. Responsive Ladder & Dark Mode');
        for (const r of responsive) {
            lines.push(`- **${r.width}x${r.height}:** scrollHeight=\`${r.scrollHeight}px\`, overflowX=\`${r.overflowX}\`, screenshot=\`${path.basename(r.screenshot)}\``);
        }
        if (extras.darkScreenshot) {
            lines.push(`- **Dark Mode:** \`${path.basename(extras.darkScreenshot)}\``);
        }
        lines.push('');
    }
    if (webgl) {
        lines.push('## 8. WebGL, Three.js Scene Graphs, glTF Export & GLSL Shaders');
        if (extras.deepWebgl) {
            const gs = extras.deepWebgl.gpuStats;
            lines.push(`- **3D Engines:** ${extras.deepWebgl.enginesDetected.join(', ') || 'None'}`);
            lines.push(`- **GPU Pipeline Stats:** FBO passes=\`${gs.totalFboPasses}\`, instanced draws=\`${gs.totalInstancedDraws}\` (max instances=\`${gs.maxInstanceCount}\`), GPU textures=\`${gs.gpuTexturesCount}\`, uploaded buffers=\`${gs.totalUploadedBufferKb} KB\``);
            if (extras.deepWebgl.gltfPath) {
                lines.push(`- **Live glTF 2.0 Export:** \`models/scene/scene.gltf\` + \`scene.bin\``);
            }
            if (extras.deepWebgl.canvasFrames.length > 0) {
                lines.push(`- **GPU Canvas PNG Frames:** ${extras.deepWebgl.canvasFrames.map((f) => `\`${path.basename(f)}\``).join(', ')}`);
            }
        }
        for (const ctx of webgl.contexts) {
            lines.push(`- **Context (${ctx.type} ${ctx.width}x${ctx.height}):** ${ctx.drawCalls} draw calls, ${ctx.programsLinked} linked programs (${ctx.activePrograms} active)`);
        }
        for (const sg of webgl.sceneGraphs) {
            lines.push(`- **Live 3D Scene (${sg.canvasSize}):** ${sg.totalMeshes} meshes, ~${sg.totalTriangles} tris, ${sg.lights.length} lights, camera=${sg.camera ? `${sg.camera.type} fov=${sg.camera.fov} pos=${JSON.stringify(sg.camera.position)}` : 'unknown'}`);
        }
        const activeCount = webgl.shaders.filter((s) => s.usedInActiveProgram).length;
        const customShaders = webgl.shaders.filter((s) => s.isCustomShader);
        lines.push(`- **Captured Shaders:** ${webgl.shaders.length} total (${activeCount} active at runtime, ${customShaders.length} custom)`);
        for (const sh of customShaders.slice(0, 6)) {
            lines.push(`\n### Custom Shader #${sh.id} (${sh.type}) — Active: ${sh.usedInActiveProgram} (${sh.lineCount} lines)`);
            lines.push('```glsl');
            lines.push(sh.source.slice(0, 1800));
            lines.push('```');
        }
        if (webgl.uniforms.length > 0) {
            lines.push('\n### Sampled Runtime Uniforms');
            for (const u of webgl.uniforms.slice(0, 25)) {
                lines.push(`- Program ${u.programId} \`${u.name}\` (${u.setter}): \`${JSON.stringify(u.sampleValue)}\``);
            }
        }
        lines.push('');
    }
    if (extras.heroOcrText) {
        lines.push('## 9. OCR Visual Text');
        lines.push('```text');
        lines.push(extras.heroOcrText.slice(0, 1500));
        lines.push('```');
        lines.push('');
    }
    lines.push('## 10. Capture Inventory & Limitations');
    lines.push(`- **Localized Assets:** ${assets.length} | **Source Maps:** ${sourceMapFiles.length} | **Video Stills:** ${extras.videoFrames.length}`);
    lines.push(`- **Playwright Verification Script:** \`verify_rebuild.mjs\``);
    lines.push(`- **Screenshots:** ${screenshots.map((s) => `\`${path.basename(s)}\``).join(', ')}`);
    lines.push(`- **Motion Frames:** ${motionFrames.length} frames in \`motion-frames/\``);
    for (const lim of limitations)
        lines.push(`- Limitation: ${lim}`);
    return lines.join('\n');
}
const FULL_MODES = {
    assets: true,
    coverage: true,
    designSystem: true,
    dom: true,
    webgl: true,
    animations: true,
    scrollMotion: true,
    interactions: true,
    responsive: true,
    sourceMaps: true,
    screenshots: true,
    zip: true,
};
export async function runCapture(opts) {
    const m = { ...FULL_MODES, ...(opts.modes || {}) };
    const hostSlug = new URL(opts.url).hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const jobId = `sc_${hostSlug}_${crypto.randomBytes(4).toString('hex')}`;
    const outDir = opts.outDir || path.resolve('/tmp', `sitecraft-${hostSlug}-${Date.now()}`);
    const dirs = {
        original: path.join(outDir, 'original'),
        analysis: path.join(outDir, 'analysis'),
        assets: path.join(outDir, 'assets'),
        fonts: path.join(outDir, 'fonts'),
        models: path.join(outDir, 'models'),
        media: path.join(outDir, 'media'),
        shaders: path.join(outDir, 'shaders'),
        styles: path.join(outDir, 'styles'),
        screenshots: path.join(outDir, 'screenshots'),
        motionFrames: path.join(outDir, 'motion-frames'),
        sourceMaps: path.join(outDir, 'source-maps'),
    };
    await Promise.all(Object.values(dirs).map((d) => fs.mkdir(d, { recursive: true })));
    const limitations = [];
    const responseHeaders = {};
    try {
        const rawRes = await fetch(opts.url, { redirect: 'follow' });
        rawRes.headers.forEach((v, k) => {
            responseHeaders[k] = v;
        });
        await fs.writeFile(path.join(dirs.original, 'server.html'), await rawRes.text(), 'utf8');
    }
    catch {
        limitations.push('Could not fetch raw SSR server.html via direct HTTP fetch.');
    }
    const viewportWidth = opts.viewportWidth ?? 1440;
    const viewportHeight = opts.viewportHeight ?? 900;
    const { browser, isExternalCdp } = await launchCraftBrowser({ headless: true, cdpUrl: opts.cdpUrl });
    const context = isExternalCdp
        ? browser.contexts()[0] || (await browser.newContext())
        : await browser.newContext({
            viewport: { width: viewportWidth, height: viewportHeight },
            deviceScaleFactor: 1,
        });
    const page = await context.newPage();
    await page.addInitScript(getBrowserInitScript());
    const capturedAssets = new Map();
    const seenNames = new Set();
    const sourceMapUrls = new Set();
    const inlineSourceMaps = [];
    const capturedJsBodies = [];
    page.on('response', async (res) => {
        try {
            const reqUrl = res.url();
            if (!reqUrl.startsWith('http'))
                return;
            const status = res.status();
            if (status < 200 || status >= 400)
                return;
            const ct = (res.headers()['content-type'] || '').toLowerCase();
            const category = classifyAsset(reqUrl, ct);
            if ((m.animations || m.webgl || m.sourceMaps) && (category === 'script' || category === 'style')) {
                try {
                    const txt = await res.text();
                    if (category === 'script' && (m.animations || m.webgl) && capturedJsBodies.length < 16 && txt.length < 4 * 1024 * 1024) {
                        capturedJsBodies.push(txt);
                    }
                    if (m.sourceMaps) {
                        const smMatch = txt.match(/[#@]\s*sourceMappingURL=([^\s*]+)/i);
                        if (smMatch) {
                            const ref = smMatch[1].trim();
                            if (ref.startsWith('data:application/json') && ref.includes('base64,')) {
                                try {
                                    const b64 = ref.split('base64,')[1];
                                    inlineSourceMaps.push({ originUrl: reqUrl, json: JSON.parse(Buffer.from(b64, 'base64').toString('utf8')) });
                                }
                                catch { }
                            }
                            else {
                                try {
                                    sourceMapUrls.add(new URL(ref, reqUrl).href);
                                }
                                catch { }
                            }
                        }
                        if (reqUrl.endsWith('.js') || reqUrl.endsWith('.mjs') || reqUrl.endsWith('.css')) {
                            sourceMapUrls.add(`${reqUrl}.map`);
                        }
                    }
                }
                catch { }
            }
            if (!m.assets || capturedAssets.has(reqUrl))
                return;
            if (!['image', 'font', 'model', 'media'].includes(category))
                return;
            const buf = await res.body();
            if (buf.byteLength === 0 || buf.byteLength > 25 * 1024 * 1024)
                return;
            const folder = category === 'font'
                ? dirs.fonts
                : category === 'model'
                    ? dirs.models
                    : category === 'media'
                        ? dirs.media
                        : dirs.assets;
            let fname = safeFilename(reqUrl);
            if (seenNames.has(`${folder}/${fname}`)) {
                const ext = path.extname(fname);
                fname = `${path.basename(fname, ext)}_${capturedAssets.size}${ext}`;
            }
            seenNames.add(`${folder}/${fname}`);
            const absPath = path.join(folder, fname);
            await fs.writeFile(absPath, buf);
            capturedAssets.set(reqUrl, {
                url: reqUrl,
                localPath: path.relative(outDir, absPath),
                category,
                contentType: ct,
                sizeBytes: buf.byteLength,
            });
        }
        catch { }
    });
    const screenshots = [];
    let desktopShot;
    let baseProfile = {
        title: '',
        description: '',
        canonical: '',
        canvasCount: 0,
        svgCount: 0,
        videoCount: 0,
        wordCount: 0,
        scrollHeight: 0,
    };
    let dom = undefined;
    let designSystem = undefined;
    let animations = undefined;
    let motionFrames = [];
    let rafTracks = [];
    let interactionStates = undefined;
    let webgl = undefined;
    let deepWebgl;
    const videoFrames = [];
    let responsive = undefined;
    let darkScreenshot;
    let pageTransition = null;
    try {
        if (m.coverage) {
            await page.coverage.startCSSCoverage({ resetOnNavigation: false });
        }
        await page.goto(opts.url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {
            limitations.push('networkidle timed out after 45s; continued with loaded DOM.');
        });
        await page.waitForTimeout(opts.waitAfterLoadMs ?? 1200);
        await waitForPreloaderToSettle(page, 3800);
        if (m.screenshots) {
            desktopShot = path.join(dirs.screenshots, 'desktop.png');
            await page.screenshot({ path: desktopShot, fullPage: false });
            screenshots.push(desktopShot);
        }
        baseProfile = await page.evaluate(() => ({
            title: document.title || '',
            description: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
            canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
            canvasCount: document.querySelectorAll('canvas').length,
            svgCount: document.querySelectorAll('svg').length,
            videoCount: document.querySelectorAll('video').length,
            wordCount: (document.body.innerText || '').trim().split(/\s+/).filter(Boolean).length,
            scrollHeight: document.body.scrollHeight,
        }));
        dom = m.dom ? await extractDomReport(page) : undefined;
        designSystem = m.designSystem ? await extractDesignSystem(page) : undefined;
        // Motion + ACTIVE wheel-driven rAF sampling
        if (m.animations || m.scrollMotion) {
            try {
                const rafPromise = page.evaluate(() => {
                    const fn = window
                        .__SITECRAFT_SAMPLE_RAF__;
                    return fn ? fn(1050) : [];
                });
                await page.mouse.move(720, 450);
                await page.mouse.wheel(0, 480);
                await page.waitForTimeout(280);
                await page.mouse.wheel(0, 480);
                rafTracks = await rafPromise;
                await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
                await page.waitForTimeout(250);
            }
            catch {
                limitations.push('Live rAF wheel-scroll timing sample skipped.');
            }
            const adaptiveSteps = opts.scrollSteps ?? Math.min(12, Math.max(6, Math.round(baseProfile.scrollHeight / 1800)));
            const animRes = await extractAnimationsAndProbeScroll(page, dirs.motionFrames, adaptiveSteps, m.scrollMotion);
            animations = animRes.animations;
            motionFrames = animRes.motionFrames;
        }
        if (m.interactions) {
            try {
                interactionStates = await probeHoverStates(page, 12);
            }
            catch {
                limitations.push('Hover interaction probe encountered a detached/moving element.');
            }
        }
        if (m.webgl) {
            try {
                deepWebgl = await extractDeepWebGL(page, outDir, {
                    captureFrames: m.screenshots,
                    maxMeshes: opts.maxMeshes ?? 60,
                    exportGltf: true,
                });
                webgl = {
                    contexts: deepWebgl.contexts,
                    shaders: deepWebgl.shaders,
                    uniforms: deepWebgl.uniforms,
                    sceneGraphs: deepWebgl.sceneGraphs,
                };
                for (const sh of webgl.shaders) {
                    const ext = sh.type === 'VERTEX_SHADER' ? 'vert.glsl' : 'frag.glsl';
                    await fs.writeFile(path.join(dirs.shaders, `shader_${sh.id}_${ext}`), sh.source, 'utf8');
                }
            }
            catch {
                limitations.push('WebGL deep inspection encountered an error.');
            }
        }
        if (opts.includeVideoFrames && baseProfile.videoCount > 0) {
            const videos = page.locator('video');
            const count = Math.min(await videos.count(), 4);
            for (let i = 0; i < count; i++) {
                try {
                    const dest = path.join(dirs.screenshots, `video-frame-${i + 1}.png`);
                    await videos.nth(i).screenshot({ path: dest, timeout: 4000 });
                    videoFrames.push(dest);
                }
                catch { }
            }
        }
        // Sort longest URLs first so shorter URL prefixes never corrupt longer query-string URLs
        const sortedAssets = Array.from(capturedAssets.entries()).sort((a, b) => b[0].length - a[0].length);
        if (m.coverage) {
            const coverage = await page.coverage.stopCSSCoverage();
            const chunks = [];
            for (const entry of coverage) {
                if (!entry.text)
                    continue;
                for (const range of entry.ranges) {
                    chunks.push(entry.text.slice(range.start, range.end));
                }
            }
            let usedCss = [
                '/* SiteCraft Applied CSS Coverage + Extracted @font-face */',
                ...(designSystem?.fonts.fontFaces || []),
                ...chunks,
            ].join('\n\n');
            for (const [remoteUrl, record] of sortedAssets) {
                usedCss = usedCss.split(remoteUrl).join(`../${record.localPath}`);
                try {
                    const pathname = new URL(remoteUrl).pathname;
                    if (pathname.length > 4) {
                        usedCss = usedCss.split(`url("${pathname}")`).join(`url("../${record.localPath}")`);
                        usedCss = usedCss.split(`url('${pathname}')`).join(`url('../${record.localPath}')`);
                        usedCss = usedCss.split(`url(${pathname})`).join(`url(../${record.localPath})`);
                    }
                }
                catch { }
            }
            await fs.writeFile(path.join(dirs.styles, 'used.css'), usedCss, 'utf8');
        }
        const renderedHtml = await page.content();
        await fs.writeFile(path.join(dirs.original, 'rendered.html'), renderedHtml, 'utf8');
        let localizedHtml = renderedHtml;
        for (const [remoteUrl, record] of sortedAssets) {
            localizedHtml = localizedHtml.split(remoteUrl).join(`./${record.localPath}`);
            try {
                const pathname = new URL(remoteUrl).pathname;
                if (pathname.length > 4) {
                    localizedHtml = localizedHtml.split(`"${pathname}"`).join(`"./${record.localPath}"`);
                    localizedHtml = localizedHtml.split(`'${pathname}'`).join(`'./${record.localPath}'`);
                }
            }
            catch { }
        }
        await fs.writeFile(path.join(outDir, 'index.html'), localizedHtml, 'utf8');
        if (m.responsive) {
            try {
                responsive = await captureResponsiveLadder(page, dirs.screenshots);
                for (const snap of responsive)
                    screenshots.push(snap.screenshot);
                if (opts.includeDarkMode !== false) {
                    await page.setViewportSize({ width: 1440, height: 900 });
                    await page.emulateMedia({ colorScheme: 'dark' });
                    await page.waitForTimeout(450);
                    darkScreenshot = path.join(dirs.screenshots, 'responsive-dark-1440x900.png');
                    await page.screenshot({ path: darkScreenshot, fullPage: false });
                    screenshots.push(darkScreenshot);
                    await page.emulateMedia({ colorScheme: 'light' });
                }
            }
            catch {
                limitations.push('Responsive ladder capture encountered a viewport resize error.');
            }
        }
        if (opts.includePageTransitions) {
            try {
                const startUrl = page.url();
                const targetHref = await page.evaluate((orig) => {
                    for (const a of Array.from(document.querySelectorAll('a[href]'))) {
                        const href = a.getAttribute('href') || '';
                        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:'))
                            continue;
                        if (a.getAttribute('target') === '_blank')
                            continue;
                        const r = a.getBoundingClientRect();
                        const cs = getComputedStyle(a);
                        if (r.width < 8 || r.height < 8 || cs.display === 'none' || cs.visibility === 'hidden')
                            continue;
                        try {
                            const u = new URL(href, orig);
                            if (u.origin === orig && u.pathname !== window.location.pathname) {
                                a.setAttribute('data-sc-nav-probe', '1');
                                return href;
                            }
                        }
                        catch { }
                    }
                    return null;
                }, new URL(opts.url).origin);
                if (targetHref) {
                    const t0 = Date.now();
                    await page.locator('[data-sc-nav-probe="1"]').first().click({ timeout: 4000 });
                    await page.waitForTimeout(1200);
                    const transitionShot = path.join(dirs.screenshots, 'page-transition-after.png');
                    await page.screenshot({ path: transitionShot, fullPage: false });
                    screenshots.push(transitionShot);
                    pageTransition = {
                        clickedHref: targetHref,
                        fromUrl: startUrl,
                        toUrl: page.url(),
                        elapsedMs: Date.now() - t0,
                        screenshot: path.basename(transitionShot),
                    };
                }
            }
            catch {
                limitations.push('Page transition probe did not find a clickable internal route.');
            }
        }
    }
    finally {
        if (isExternalCdp)
            await page.close().catch(() => { });
        else
            await browser.close().catch(() => { });
    }
    const bundleForensics = capturedJsBodies.length > 0 ? analyzeBundleMotionAndShaders(capturedJsBodies) : undefined;
    let heroOcrText;
    if (opts.includeOcr && desktopShot) {
        try {
            const ocr = await ocrImage({ url: desktopShot, preprocess: true });
            heroOcrText = ocr.text;
        }
        catch {
            limitations.push('Optional hero OCR failed or timed out.');
        }
    }
    const sourceMapFiles = [];
    if (m.sourceMaps) {
        const extractMapJson = async (mapJson) => {
            if (Array.isArray(mapJson.sources) && Array.isArray(mapJson.sourcesContent)) {
                for (let i = 0; i < Math.min(mapJson.sources.length, 60); i++) {
                    const srcPath = mapJson.sources[i];
                    const content = mapJson.sourcesContent[i];
                    if (!srcPath || !content || srcPath.includes('node_modules'))
                        continue;
                    const cleanRel = srcPath.replace(/^(\.\.\/)+|^\//, '').replace(/[^a-zA-Z0-9._/-]/g, '_');
                    const dest = path.join(dirs.sourceMaps, cleanRel);
                    await fs.mkdir(path.dirname(dest), { recursive: true });
                    await fs.writeFile(dest, content, 'utf8');
                    sourceMapFiles.push(path.relative(outDir, dest));
                }
            }
        };
        for (const inline of inlineSourceMaps.slice(0, opts.maxSourceMaps ?? 12)) {
            try {
                await extractMapJson(inline.json);
            }
            catch { }
        }
        for (const mapUrl of Array.from(sourceMapUrls).slice(0, opts.maxSourceMaps ?? 12)) {
            try {
                const res = await fetch(mapUrl);
                if (!res.ok)
                    continue;
                const mapJson = (await res.json());
                await extractMapJson(mapJson);
            }
            catch { }
        }
    }
    if (webgl && webgl.contexts.length === 0) {
        limitations.push('No active WebGL/WebGL2 context initialized during page load.');
    }
    if (m.sourceMaps && sourceMapFiles.length === 0) {
        limitations.push('No public .map source maps were exposed by the target.');
    }
    const assets = Array.from(capturedAssets.values());
    const baseResult = {
        url: opts.url,
        title: baseProfile.title,
        outDir,
        briefPath: path.join(outDir, 'REBUILD.md'),
        profile: {
            ...baseProfile,
            libraries: Array.from(new Set([
                ...(animations?.libraries || []),
                ...(bundleForensics?.gsapPluginsDetected.length ? ['GSAP'] : []),
                ...(deepWebgl?.enginesDetected || []),
            ])),
            frameworkPayloads: dom?.frameworkPayloads || [],
            responseHeaders,
        },
        dom,
        designSystem,
        animations,
        interactionStates,
        responsive,
        webgl,
        assets,
        sourceMapFiles,
        screenshots,
        motionFrames,
        limitations,
    };
    const writes = [
        fs.writeFile(path.join(dirs.analysis, 'runtime.json'), JSON.stringify(baseResult.profile, null, 2), 'utf8'),
        fs.writeFile(path.join(dirs.analysis, 'manifest.json'), JSON.stringify(assets, null, 2), 'utf8'),
        fs.writeFile(path.join(dirs.analysis, 'raf-timing.json'), JSON.stringify(rafTracks, null, 2), 'utf8'),
    ];
    if (bundleForensics) {
        writes.push(fs.writeFile(path.join(dirs.analysis, 'bundle-forensics.json'), JSON.stringify(bundleForensics, null, 2), 'utf8'));
    }
    if (dom)
        writes.push(fs.writeFile(path.join(dirs.analysis, 'dom.json'), JSON.stringify(dom, null, 2), 'utf8'));
    if (designSystem) {
        writes.push(fs.writeFile(path.join(dirs.analysis, 'design-tokens.json'), JSON.stringify(designSystem, null, 2), 'utf8'));
    }
    if (animations) {
        writes.push(fs.writeFile(path.join(dirs.analysis, 'animations.json'), JSON.stringify(animations, null, 2), 'utf8'));
        writes.push(fs.writeFile(path.join(dirs.analysis, 'scroll-motion.json'), JSON.stringify(animations.scrollMotionDiffs, null, 2), 'utf8'));
    }
    if (interactionStates) {
        writes.push(fs.writeFile(path.join(dirs.analysis, 'interaction-states.json'), JSON.stringify(interactionStates, null, 2), 'utf8'));
    }
    if (responsive) {
        writes.push(fs.writeFile(path.join(dirs.analysis, 'responsive.json'), JSON.stringify(responsive, null, 2), 'utf8'));
    }
    if (webgl) {
        writes.push(fs.writeFile(path.join(dirs.analysis, 'webgl.json'), JSON.stringify(deepWebgl || webgl, null, 2), 'utf8'));
        writes.push(fs.writeFile(path.join(dirs.analysis, 'scene-graph.json'), JSON.stringify(webgl.sceneGraphs, null, 2), 'utf8'));
    }
    if (m.screenshots && m.responsive) {
        writes.push(fs.writeFile(path.join(outDir, 'verify_rebuild.mjs'), buildPlaywrightVerifyScript('screenshots/desktop.png', 'screenshots/responsive-390x844.png'), 'utf8'));
    }
    await Promise.all(writes);
    const briefMarkdown = buildMarkdownBrief(baseResult, {
        jobId,
        rafTracks,
        bundleForensics,
        deepWebgl,
        videoFrames,
        darkScreenshot,
        pageTransition,
        heroOcrText,
    });
    await fs.writeFile(baseResult.briefPath, briefMarkdown, 'utf8');
    await fs.writeFile(path.join(outDir, 'capture.json'), JSON.stringify(baseResult, null, 2), 'utf8');
    let zipPath;
    if (m.zip) {
        const zPath = path.join(outDir, 'capture.zip');
        await createZipArchive(outDir, zPath);
        zipPath = zPath;
    }
    await saveJobResult(jobId, {
        jobId,
        status: 'completed',
        url: opts.url,
        outDir,
        briefPath: baseResult.briefPath,
        zipPath,
        gltfPath: deepWebgl?.gltfPath,
        completedAt: new Date().toISOString(),
    });
    // Automatically memorize public reference sites into ~/.sitecraft/vault/ (skip localhost/dev servers to prevent Vault pollution)
    try {
        const host = new URL(opts.url).hostname.toLowerCase();
        const isLocalDev = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1' || host.endsWith('.local');
        if (!isLocalDev) {
            await recordCaptureToVault({ ...baseResult, jobId, gltfPath: deepWebgl?.gltfPath }, { bundleForensics, deepWebgl, rafTracks });
        }
    }
    catch { }
    return {
        ...baseResult,
        jobId,
        zipPath,
        gltfPath: deepWebgl?.gltfPath,
        briefMarkdown: opts.maxChars ? briefMarkdown.slice(0, opts.maxChars) : briefMarkdown,
    };
}
