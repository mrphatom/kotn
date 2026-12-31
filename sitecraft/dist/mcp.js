#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { launchCraftBrowser } from './utils/launchBrowser.js';
import { runCapture } from './capture/captureEngine.js';
import { runLiveInteractions } from './extractors/interactions.js';
import { mapSiteRoutes } from './extractors/mapSite.js';
import { analyzeSpreadsheet, compareScreenshots, extractColorPaletteFromImage, ocrDocument, ocrImage, parsePdfDocument, } from './extractors/mediaAndOcr.js';
import { analyzeCss, analyzeHtml, analyzeJavascript, batchScrape, crawlSite, extractContacts, extractSocials, extractStructuredData, scrapeUrl, searchDeep, searchWeb, } from './extractors/webAndAnalyzers.js';
import { cacheInvalidate, loadJobResult } from './utils/cache.js';
import { closePlaywrightSession, execPlaywrightSteps, openPlaywrightSession, } from './utils/playwrightSession.js';
import { registerDesignTools } from './design/registerDesignTools.js';
import { compareVaultEntries, composeBlueprintFromVault, deleteVaultEntry, deleteVaultPreference, getVaultStats, ingestCaptureDirToVault, listVaultCategories, listVaultPreferences, loadVaultEntry, queryVaultPatterns, saveVaultPreference, searchVault, slugifyUrl, updateVaultMetadata, } from './vault/vaultEngine.js';
import { exportFigmaTokens, inspectFigmaFile, iterateFigmaDirections, manageFigmaComments, } from './figma/figmaBridge.js';
const server = new McpServer({
    name: 'sitecraft',
    version: '4.2.0',
});
// Global error boundary wrapping every registered tool (all 57 RE + Playwright + Design tools)
const origServerTool = server.tool.bind(server);
server.tool = (...args) => {
    const toolName = String(args[0] || 'sitecraft_tool');
    const lastIdx = args.length - 1;
    const origHandler = args[lastIdx];
    if (typeof origHandler === 'function') {
        args[lastIdx] = async (...hArgs) => {
            try {
                return await origHandler(...hArgs);
            }
            catch (err) {
                return {
                    isError: true,
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                error: err instanceof Error ? err.message : String(err),
                                tool: toolName,
                                hint: 'Verify URL reachability, file path, CSS selector syntax, or active session_id.',
                            }, null, 2),
                        },
                    ],
                };
            }
        };
    }
    return origServerTool(...args);
};
const jsonOut = (data) => ({
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
});
const safe = (_toolName, fn) => fn;
// ==================== 1–12: DEEP REVERSE-ENGINEERING & REBUILD ====================
server.tool('sitecraft_rebuild_brief', 'THE handoff tool. Runs every capture subsystem in one live Chromium pass: design tokens, typography, applied CSS (used.css), DOM, 8-step scroll-motion diffs + rAF frame timing, hover states, responsive + dark-mode ladder, page transitions, active/custom WebGL GLSL shaders & uniforms, Three.js scene graph, video stills, optional OCR, source-map recovery, localized assets, REBUILD.md, and capture.zip.', {
    url: z.string().url(),
    out_dir: z.string().optional(),
    viewport_width: z.number().int().min(320).max(3840).optional().default(1440),
    viewport_height: z.number().int().min(480).max(2160).optional().default(900),
    scroll_steps: z.number().int().min(1).max(16).optional().default(8),
    include_coverage: z.boolean().optional().default(true),
    include_interactions: z.boolean().optional().default(true),
    include_scroll_motion: z.boolean().optional().default(true),
    include_responsive: z.boolean().optional().default(true),
    include_page_transitions: z.boolean().optional().default(true),
    include_video_frames: z.boolean().optional().default(true),
    include_ocr: z.boolean().optional().default(false),
    recover_source_maps: z.boolean().optional().default(true),
    include_zip: z.boolean().optional().default(true),
    max_chars: z.number().int().optional().default(400000),
}, async (p) => safe('sitecraft_rebuild_brief', async (args) => {
    const res = await runCapture({
        url: args.url,
        outDir: args.out_dir,
        viewportWidth: args.viewport_width,
        viewportHeight: args.viewport_height,
        scrollSteps: args.scroll_steps,
        includePageTransitions: args.include_page_transitions,
        includeVideoFrames: args.include_video_frames,
        includeOcr: args.include_ocr,
        maxChars: args.max_chars,
        modes: {
            coverage: args.include_coverage,
            interactions: args.include_interactions,
            scrollMotion: args.include_scroll_motion,
            responsive: args.include_responsive,
            sourceMaps: args.recover_source_maps,
            zip: args.include_zip,
        },
    });
    return {
        content: [
            {
                type: 'text',
                text: `${res.briefMarkdown}\n\n---\n**Job ID:** \`${res.jobId}\`\n**Bundle Directory:** \`${res.outDir}\`\n**Rebuild Brief:** \`${res.briefPath}\`\n**Zip Archive:** \`${res.zipPath || 'disabled'}\``,
            },
        ],
    };
})(p));
server.tool('sitecraft_get_capture_result', 'Retrieve metadata and artifact paths for a previously completed SiteCraft capture job by job_id.', { job_id: z.string(), wait_seconds: z.number().int().optional().default(5) }, async ({ job_id }) => {
    const data = await loadJobResult(job_id);
    if (!data)
        return jsonOut({ error: `Job '${job_id}' not found` });
    return jsonOut(data);
});
server.tool('sitecraft_reverse_engineer_full', 'Single-page capture combining DOM, design tokens, assets, animations, WebGL/shaders, scene graph, and structured data in one call.', {
    url: z.string().url(),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    include_dom_tree: z.boolean().optional().default(true),
    fetch_asset_metadata: z.boolean().optional().default(true),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        viewportWidth: p.viewport_width,
        viewportHeight: p.viewport_height,
        modes: {
            dom: p.include_dom_tree,
            assets: p.fetch_asset_metadata,
            designSystem: true,
            animations: true,
            scrollMotion: true,
            webgl: true,
            interactions: true,
            coverage: false,
            responsive: false,
            sourceMaps: false,
            screenshots: true,
            zip: false,
        },
    });
    return jsonOut({
        jobId: res.jobId,
        outDir: res.outDir,
        profile: res.profile,
        dom: res.dom,
        designSystem: res.designSystem,
        animations: res.animations,
        interactionStates: res.interactionStates,
        webgl: res.webgl ? { ...res.webgl, shaders: res.webgl.shaders.map(({ source: _s, ...meta }) => meta) } : null,
        assetsCount: res.assets.length,
    });
});
server.tool('sitecraft_reverse_engineer_dom', 'Render page in headless Chromium and extract post-JS DOM structure, headings (H1-H6), landmarks, forms, links, inline SVGs, framework payloads, and raw vs rendered HTML paths.', {
    url: z.string().url(),
    include_dom_tree: z.boolean().optional().default(true),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    wait_for_load: z.number().int().optional().default(1200),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        viewportWidth: p.viewport_width,
        viewportHeight: p.viewport_height,
        waitAfterLoadMs: p.wait_for_load,
        modes: {
            dom: true,
            assets: false,
            coverage: false,
            designSystem: false,
            webgl: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    return jsonOut({
        outDir: res.outDir,
        renderedHtmlPath: path.join(res.outDir, 'original/rendered.html'),
        serverHtmlPath: path.join(res.outDir, 'original/server.html'),
        dom: p.include_dom_tree ? res.dom : { title: res.dom?.title, headings: res.dom?.headings, links: res.dom?.links },
    });
});
server.tool('sitecraft_reverse_engineer_animations', 'Analyze GSAP, ScrollTrigger, Lenis, Framer Motion, Lottie, WAAPI, CSS @keyframes, rAF live timing curves, hover states, and measured scroll-motion diffs with motion-frame screenshots.', {
    url: z.string().url(),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    scroll_steps: z.number().int().min(1).max(16).optional().default(8),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        viewportWidth: p.viewport_width,
        viewportHeight: p.viewport_height,
        scrollSteps: p.scroll_steps,
        modes: {
            animations: true,
            scrollMotion: true,
            interactions: true,
            assets: false,
            coverage: false,
            designSystem: false,
            dom: false,
            webgl: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    return jsonOut({
        outDir: res.outDir,
        animations: res.animations,
        interactionStates: res.interactionStates,
        motionFrames: res.motionFrames,
        rafTimingPath: path.join(res.outDir, 'analysis/raf-timing.json'),
    });
});
server.tool('sitecraft_reverse_engineer_webgl', 'Capture live WebGL/WebGL2 contexts, engines (Three.js/Babylon/Cesium/Pixi), active vs dead & custom vs boilerplate GLSL shaders, sampled uniforms, and optional GPU canvas PNG frames.', {
    url: z.string().url(),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    capture_frame: z.boolean().optional().default(true),
    include_shader_source: z.boolean().optional().default(false),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        viewportWidth: p.viewport_width,
        viewportHeight: p.viewport_height,
        modes: {
            webgl: true,
            screenshots: p.capture_frame,
            assets: false,
            coverage: false,
            designSystem: false,
            dom: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            zip: false,
        },
    });
    return jsonOut({
        outDir: res.outDir,
        shadersDir: path.join(res.outDir, 'shaders'),
        contexts: res.webgl?.contexts || [],
        sceneGraphs: res.webgl?.sceneGraphs || [],
        uniforms: res.webgl?.uniforms || [],
        shaders: (res.webgl?.shaders || []).map((s) => ({
            id: s.id,
            type: s.type,
            usedInActiveProgram: s.usedInActiveProgram,
            isCustomShader: s.isCustomShader,
            canvasSize: s.canvasSize,
            lineCount: s.lineCount,
            file: path.join(res.outDir, 'shaders', `shader_${s.id}_${s.type === 'VERTEX_SHADER' ? 'vert' : 'frag'}.glsl`),
            ...(p.include_shader_source ? { source: s.source } : {}),
        })),
    });
});
server.tool('sitecraft_extract_scene_graph', 'Walk a page Three.js / React Three Fiber scene: every mesh, geometry & triangle count, PBR material parameters, lights, environment map, and active camera.', {
    url: z.string().url(),
    max_meshes: z.number().int().optional().default(60),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
}, async (p) => safe('sitecraft_extract_scene_graph', async (args) => {
    const res = await runCapture({
        url: args.url,
        viewportWidth: args.viewport_width,
        viewportHeight: args.viewport_height,
        maxMeshes: args.max_meshes,
        modes: {
            webgl: true,
            assets: false,
            coverage: false,
            designSystem: false,
            dom: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    return jsonOut({
        url: args.url,
        outDir: res.outDir,
        gltfPath: res.gltfPath ?? null,
        contexts: res.webgl?.contexts || [],
        sceneGraphs: res.webgl?.sceneGraphs || [],
        note: res.webgl?.sceneGraphs?.length
            ? 'Live Three.js / R3F scene graph extracted (and glTF 2.0 written if meshes present).'
            : 'Scene graph was inside a closed module closure; check contexts, shaders, and uniforms via sitecraft_reverse_engineer_webgl.',
    });
})(p));
server.tool('sitecraft_reverse_engineer_assets', 'Catalog and download all webpage assets — images, videos, fonts, SVGs, 3D models (.glb/.hdr), scripts, stylesheets — with sizes and content-types.', {
    url: z.string().url(),
    max_assets: z.number().int().optional().default(200),
    fetch_metadata: z.boolean().optional().default(true),
    include_content: z.boolean().optional().default(false),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        modes: {
            assets: true,
            coverage: false,
            designSystem: false,
            dom: false,
            webgl: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    return jsonOut({ outDir: res.outDir, count: res.assets.length, assets: res.assets.slice(0, p.max_assets) });
});
server.tool('sitecraft_extract_assets', 'Discover and download images, fonts, videos, SVGs, and 3D models on a webpage locally.', {
    url: z.string().url(),
    max_assets: z.number().int().optional().default(150),
    fetch_metadata: z.boolean().optional().default(true),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        modes: {
            assets: true,
            coverage: false,
            designSystem: false,
            dom: false,
            webgl: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    return jsonOut({ outDir: res.outDir, assets: res.assets.slice(0, p.max_assets) });
});
server.tool('sitecraft_extract_site_profile', 'Single-load executive survey: design tokens, webfonts, animations, framework internals, headers, robots.txt, JSON-LD, and optional source map recovery.', {
    url: z.string().url(),
    fetch_robots: z.boolean().optional().default(true),
    recover_source_maps: z.boolean().optional().default(false),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
}, async (p) => {
    const [res, siteMap] = await Promise.all([
        runCapture({
            url: p.url,
            viewportWidth: p.viewport_width,
            viewportHeight: p.viewport_height,
            modes: {
                dom: true,
                designSystem: true,
                animations: true,
                sourceMaps: p.recover_source_maps,
                assets: false,
                coverage: false,
                webgl: false,
                scrollMotion: false,
                interactions: false,
                responsive: false,
                screenshots: false,
                zip: false,
            },
        }),
        p.fetch_robots ? mapSiteRoutes(p.url, 25) : Promise.resolve(null),
    ]);
    return jsonOut({
        profile: res.profile,
        robotsTxt: siteMap?.robotsTxt ?? null,
        sitemaps: siteMap?.sitemaps ?? [],
        topColors: res.designSystem?.colors.slice(0, 10),
        fonts: res.designSystem?.fonts.loaded.slice(0, 15),
        licensedFontWarnings: res.designSystem?.fonts.licensedHostWarnings,
        sourceMapFiles: res.sourceMapFiles,
    });
});
server.tool('sitecraft_extract_design_system', 'Extract real rendered design system: :root CSS custom properties, frequency-ranked palette, complete typography scale, fonts + license warnings, spacing, radii, shadows, easings, z-index, and layout sections.', {
    url: z.string().url(),
    include_fonts: z.boolean().optional().default(true),
    include_animations: z.boolean().optional().default(true),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
}, async (p) => safe('sitecraft_extract_design_system', async (args) => {
    const res = await runCapture({
        url: args.url,
        viewportWidth: args.viewport_width,
        viewportHeight: args.viewport_height,
        modes: {
            designSystem: true,
            animations: args.include_animations,
            assets: false,
            coverage: false,
            dom: false,
            webgl: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    const ds = res.designSystem
        ? args.include_fonts
            ? res.designSystem
            : { ...res.designSystem, fonts: { loaded: [], fontFaces: [], licensedHostWarnings: res.designSystem.fonts.licensedHostWarnings, scale: [] } }
        : undefined;
    return jsonOut({
        designSystem: ds,
        ...(args.include_animations ? { keyframes: res.animations?.keyframes, lenis: res.animations?.lenis } : {}),
    });
})(p));
server.tool('sitecraft_extract_source_maps', 'Discover and recover original TypeScript/JSX/CSS source files from exposed .map source maps on a target page.', {
    url: z.string().url(),
    recover: z.boolean().optional().default(true),
    max_maps: z.number().int().optional().default(12),
    include_content: z.boolean().optional().default(false),
}, async (p) => safe('sitecraft_extract_source_maps', async (args) => {
    const res = await runCapture({
        url: args.url,
        maxSourceMaps: args.max_maps,
        modes: {
            sourceMaps: args.recover,
            assets: false,
            coverage: false,
            designSystem: false,
            dom: false,
            webgl: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            screenshots: false,
            zip: false,
        },
    });
    const files = res.sourceMapFiles.slice(0, args.max_maps * 5);
    let contents;
    if (args.include_content && files.length > 0) {
        contents = {};
        for (const rel of files.slice(0, 10)) {
            try {
                contents[rel] = (await fs.readFile(path.join(res.outDir, rel), 'utf8')).slice(0, 6000);
            }
            catch { }
        }
    }
    return jsonOut({
        outDir: res.outDir,
        sourceMapsDir: path.join(res.outDir, 'source-maps'),
        recoveredCount: res.sourceMapFiles.length,
        files,
        ...(contents ? { contents } : {}),
    });
})(p));
// ==================== 13–16: CSS, HTML, JS & PAGE STATE ANALYZERS ====================
server.tool('sitecraft_analyze_css', 'Analyze rendered CSS: CDP coverage ratio (used vs unused bytes), media queries, :root custom properties, rule counts, and optional selectors.', {
    url: z.string().url(),
    include_selectors: z.boolean().optional().default(false),
    max_selectors: z.number().int().optional().default(80),
}, async (p) => jsonOut(await analyzeCss(p)));
server.tool('sitecraft_analyze_html', 'Audit HTML structure for SEO readiness, WCAG accessibility checks, semantic landmark distribution, and SSR/SPA framework detection.', {
    url: z.string().url(),
    check_seo: z.boolean().optional().default(true),
    check_accessibility: z.boolean().optional().default(true),
    check_semantic: z.boolean().optional().default(true),
    detect_frameworks: z.boolean().optional().default(true),
}, async (p) => jsonOut(await analyzeHtml(p)));
server.tool('sitecraft_analyze_javascript', 'Inspect loaded JavaScript bundles, compute total JS payload size, and fingerprint libraries/frameworks (React, Next, Vue, Three.js, GSAP, Lenis, Framer Motion, etc.).', {
    url: z.string().url(),
    detect_libraries: z.boolean().optional().default(true),
    analyze_bundles: z.boolean().optional().default(true),
    max_bundle_size_kb: z.number().int().optional().default(2000),
}, async (p) => jsonOut(await analyzeJavascript(p)));
server.tool('sitecraft_analyze_page_state', 'Capture live page state: title, JSON-LD structured data, headings, computed styles on key elements, and internal/external link inventory.', {
    url: z.string().url(),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    wait_for_load: z.number().int().optional().default(1000),
}, async (p) => {
    const res = await runCapture({
        url: p.url,
        viewportWidth: p.viewport_width,
        viewportHeight: p.viewport_height,
        waitAfterLoadMs: p.wait_for_load,
        modes: {
            dom: true,
            designSystem: true,
            assets: false,
            coverage: false,
            webgl: false,
            animations: false,
            scrollMotion: false,
            interactions: false,
            responsive: false,
            sourceMaps: false,
            screenshots: false,
            zip: false,
        },
    });
    return jsonOut({
        url: p.url,
        title: res.title,
        dom: res.dom,
        topColors: res.designSystem?.colors.slice(0, 8),
        typeScale: res.designSystem?.fonts.scale.slice(0, 10),
    });
});
// ==================== 17–20: INTERACTION, SCREENSHOTS, DIFF & PALETTE ====================
server.tool('sitecraft_interact_with_page', 'Simulate real user interactions (hover, click, move_mouse, scroll, wheel, type, fill, press, select, wait) on a live URL and return real PNG screenshot paths + before/after computed-style and DOM mutation diffs.', {
    url: z.string().url(),
    interactions: z.array(z.object({
        action: z.enum(['hover', 'click', 'move_mouse', 'scroll', 'wheel', 'type', 'fill', 'press', 'select', 'wait']),
        selector: z.string().optional(),
        x: z.number().optional(),
        y: z.number().optional(),
        delta_y: z.number().optional(),
        text: z.string().optional(),
        key: z.string().optional(),
        ms: z.number().optional(),
        capture_screenshot: z.boolean().optional().default(true),
    })),
    capture_screenshots: z.boolean().optional().default(true),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
}, async (p) => safe('sitecraft_interact_with_page', async (args) => jsonOut(await runLiveInteractions({
    url: args.url,
    actions: args.interactions.map((i) => ({ ...i, capture_screenshot: args.capture_screenshots && i.capture_screenshot !== false })),
    viewportWidth: args.viewport_width,
    viewportHeight: args.viewport_height,
})))(p));
server.tool('sitecraft_take_screenshot', 'Capture a crisp PNG screenshot of a webpage at any viewport, optional scroll_position, color_scheme (light/dark), wait_for_selector, wait_ms, or full_page.', {
    url: z.string().url(),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    full_page: z.boolean().optional().default(false),
    scroll_position: z.number().int().optional().default(0),
    color_scheme: z.enum(['light', 'dark']).optional(),
    wait_for_selector: z.string().optional(),
    wait_ms: z.number().int().min(0).max(15000).optional().default(1800),
    out_path: z.string().optional(),
}, async (p) => safe('sitecraft_take_screenshot', async (args) => {
    const hostSlug = new URL(args.url).hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filePath = args.out_path || path.resolve('/tmp', `sitecraft-shot-${hostSlug}-${args.viewport_width}x${args.viewport_height}-${Date.now()}.png`);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: args.viewport_width, height: args.viewport_height } });
        if (args.color_scheme)
            await page.emulateMedia({ colorScheme: args.color_scheme });
        await page.goto(args.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
        if (args.wait_for_selector)
            await page.waitForSelector(args.wait_for_selector, { timeout: 8000 }).catch(() => { });
        await page.waitForTimeout(args.wait_ms);
        if (args.scroll_position > 0) {
            await page.evaluate((y) => {
                window.scrollTo({ top: y, behavior: 'instant' });
                window.dispatchEvent(new Event('scroll'));
            }, args.scroll_position);
            await page.waitForTimeout(500);
        }
        await page.screenshot({ path: filePath, fullPage: args.full_page });
    }
    finally {
        await browser.close();
    }
    return jsonOut({ url: args.url, filePath, width: args.viewport_width, height: args.viewport_height, full_page: args.full_page });
})(p));
server.tool('sitecraft_compare_screenshots', 'Compare two images pixel-by-pixel using pixelmatch (accepts local file paths or URLs). Returns diffPixels, diffPercent, similarityPercent, and writes a visual diff PNG.', {
    before_url: z.string(),
    after_url: z.string(),
    threshold: z.number().min(0).max(1).optional().default(0.1),
    include_aa: z.boolean().optional().default(false),
    include_diff_image: z.boolean().optional().default(true),
}, async (p) => jsonOut(await compareScreenshots(p)));
server.tool('sitecraft_extract_color_palette', 'Extract dominant colors from an image URL or local file path using median-cut histogram quantization.', {
    url: z.string(),
    colors: z.number().int().min(2).max(24).optional().default(8),
    resize: z.number().int().min(50).max(600).optional().default(200),
}, async (p) => jsonOut(await extractColorPaletteFromImage(p)));
// ==================== 21–25: SCRAPING, CRAWLING, MAPPING & CACHE ====================
server.tool('sitecraft_scrape_url', 'Scrape a single URL into clean Markdown, HTML, or JSON (optionally rendering JavaScript and caching locally).', {
    url: z.string().url(),
    format: z.enum(['markdown', 'html', 'json']).optional().default('markdown'),
    render: z.boolean().optional().default(true),
    main_content_only: z.boolean().optional().default(false),
    include_metadata: z.boolean().optional().default(true),
    bypass_cache: z.boolean().optional().default(false),
}, async (p) => jsonOut(await scrapeUrl(p)));
server.tool('sitecraft_batch_scrape', 'Scrape multiple URLs in parallel batches with concurrency control.', {
    urls: z.array(z.string().url()).min(1).max(30),
    batch_size: z.number().int().min(1).max(10).optional().default(4),
    format: z.enum(['markdown', 'html', 'json']).optional().default('markdown'),
}, async (p) => jsonOut(await batchScrape(p)));
server.tool('sitecraft_map_site', 'Discover all routes on a website via robots.txt, sitemap.xml (including nested sitemapindex), and rendered links.', {
    url: z.string().url(),
    include_external: z.boolean().optional().default(false),
    max_urls: z.number().int().min(1).max(500).optional().default(100),
}, async (p) => safe('sitecraft_map_site', async (args) => jsonOut(await mapSiteRoutes(args.url, args.max_urls, args.include_external)))(p));
server.tool('sitecraft_crawl_site', 'Crawl multiple pages of a site: maps URLs via robots/sitemap/links then scrapes up to max_pages with real browser rendering.', {
    url: z.string().url(),
    max_pages: z.number().int().min(1).max(40).optional().default(8),
}, async (p) => jsonOut(await crawlSite(p)));
server.tool('sitecraft_cache_invalidate', 'Clear cached SiteCraft scrape/capture results globally, by namespace, or for a specific URL.', {
    namespace: z.string().optional(),
    url: z.string().optional(),
}, async (p) => jsonOut(await cacheInvalidate(p.namespace, p.url)));
// ==================== 26–34: STRUCTURED DATA, CONTACTS, OCR, PDF, SHEETS, SEARCH ====================
server.tool('sitecraft_extract_structured_data', 'Extract JSON-LD, Microdata, OpenGraph tags, and Twitter Cards from a webpage.', {
    url: z.string().url(),
    include_jsonld: z.boolean().optional().default(true),
    include_opengraph: z.boolean().optional().default(true),
    include_twitter_cards: z.boolean().optional().default(true),
    include_microdata: z.boolean().optional().default(true),
}, async (p) => jsonOut(await extractStructuredData(p)));
server.tool('sitecraft_extract_contacts', 'Extract emails, phone numbers (filtering out credit-card false positives), and physical addresses from a webpage.', {
    url: z.string().url(),
    extract_emails: z.boolean().optional().default(true),
    extract_phones: z.boolean().optional().default(true),
    extract_addresses: z.boolean().optional().default(true),
}, async (p) => jsonOut(await extractContacts(p)));
server.tool('sitecraft_extract_socials', 'Extract social profile links (X/Twitter, LinkedIn, GitHub, Instagram, Facebook, YouTube, TikTok, Discord, Dribbble, Behance) from a webpage.', {
    url: z.string().url(),
    platforms: z.array(z.string()).optional(),
}, async (p) => jsonOut(await extractSocials(p)));
server.tool('sitecraft_ocr_image', 'Extract text baked into an image URL or local screenshot/canvas PNG using local Tesseract.js with contrast & sharpen preprocessing.', {
    url: z.string(),
    language: z.string().optional().default('eng'),
    preprocess: z.boolean().optional().default(true),
}, async (p) => jsonOut(await ocrImage(p)));
server.tool('sitecraft_ocr_document', 'Extract text from a PDF document using rasterization + Tesseract OCR (falls back gracefully to structural PDF parsing).', {
    url: z.string(),
    language: z.string().optional().default('eng'),
    max_pages: z.number().int().min(1).max(20).optional().default(5),
    preprocess: z.boolean().optional().default(true),
}, async (p) => jsonOut(await ocrDocument(p)));
server.tool('sitecraft_parse_pdf', 'Pure structural text extraction from a PDF URL or local file path (fast, no OCR).', {
    url: z.string(),
    max_pages: z.number().int().min(1).max(100).optional().default(20),
}, async (p) => jsonOut(await parsePdfDocument(p)));
server.tool('sitecraft_analyze_spreadsheet', 'Download and parse a CSV, XLSX, or Google Sheets URL into sheet names, headers, row counts, and sample rows.', {
    url: z.string(),
    max_rows: z.number().int().min(1).max(200).optional().default(25),
}, async (p) => jsonOut(await analyzeSpreadsheet(p)));
server.tool('sitecraft_search_web', 'Search the web locally (DuckDuckGo HTML or optional SERPER_API_KEY) and return structured titles, URLs, and snippets.', {
    query: z.string().min(1),
    limit: z.number().int().min(1).max(20).optional().default(8),
    lang: z.string().optional().default('en'),
}, async (p) => jsonOut(await searchWeb(p)));
server.tool('sitecraft_search_deep', 'Search the web and scrape the top N results in parallel for combined search + full markdown evidence.', {
    query: z.string().min(1),
    max_results: z.number().int().min(1).max(8).optional().default(4),
    detail: z.enum(['summary', 'full']).optional().default('summary'),
}, async (p) => jsonOut(await searchDeep(p)));
// ==================== 35–37: NATIVE PERSISTENT PLAYWRIGHT SESSIONS ====================
server.tool('sitecraft_playwright_open', 'Launch a persistent Playwright Chromium session (or attach to an existing Chrome via cdp_url) with SiteCraft WebGL2/Three.js/R3F/GSAP/Lenis runtime hooks pre-injected. Returns session_id for stateful multi-step exploration.', {
    url: z.string().url(),
    viewport_width: z.number().int().optional().default(1440),
    viewport_height: z.number().int().optional().default(900),
    cdp_url: z.string().optional().describe('Optional Chrome DevTools Protocol URL (e.g. http://localhost:9222) to attach instead of launching headless'),
    headless: z.boolean().optional().default(true),
    out_dir: z.string().optional(),
}, async (p) => jsonOut(await openPlaywrightSession(p)));
server.tool('sitecraft_playwright_exec', 'Execute stateful Playwright steps inside an open SiteCraft session: goto, click, hover, fill, select, press, mouse_move, wheel, scroll, set_viewport, emulate_media, wait, wait_for_selector, screenshot, evaluate, inspect_webgl, sample_raf, and get_console.', {
    session_id: z.string(),
    steps: z.array(z.object({
        action: z.enum([
            'goto',
            'click',
            'hover',
            'fill',
            'select',
            'press',
            'mouse_move',
            'wheel',
            'scroll',
            'set_viewport',
            'emulate_media',
            'wait',
            'wait_for_selector',
            'screenshot',
            'evaluate',
            'inspect_webgl',
            'sample_raf',
            'get_console',
        ]),
        url: z.string().optional(),
        selector: z.string().optional(),
        text: z.string().optional(),
        key: z.string().optional(),
        x: z.number().optional(),
        y: z.number().optional(),
        width: z.number().int().optional(),
        height: z.number().int().optional(),
        color_scheme: z.enum(['light', 'dark', 'no-preference']).optional(),
        reduced_motion: z.enum(['reduce', 'no-preference']).optional(),
        delta_y: z.number().optional(),
        ms: z.number().optional(),
        script: z.string().optional(),
        full_page: z.boolean().optional(),
    })),
}, async (p) => safe('sitecraft_playwright_exec', async ({ session_id, steps }) => jsonOut(await execPlaywrightSteps(session_id, steps)))(p));
server.tool('sitecraft_playwright_close', 'Close a persistent SiteCraft Playwright session and return collected console errors, failed network requests, and artifact paths.', { session_id: z.string() }, async ({ session_id }) => jsonOut(await closePlaywrightSession(session_id)));
// ==================== 38–57: LOCAL DESIGN-ENGINEERING & REVIEW SUITE ====================
registerDesignTools(server);
// ==================== 58–64: PERSISTENT STRUCTURAL REFERENCE VAULT ====================
server.tool('sitecraft_vault_save', 'Memorize or enrich a website in the persistent SiteCraft Reference Vault (~/.sitecraft/vault/) from a live URL, an existing capture_dir, or an already-memorized slug — saving design tokens, gradients, typography, layout, GSAP/Lenis, WebGL, thumbnails, tags, category, rating (1–5), favorite flag, and notes.', {
    url: z.string().url().optional().describe('Live URL to capture and memorize'),
    capture_dir: z.string().optional().describe('Existing SiteCraft capture directory containing capture.json'),
    slug: z.string().optional().describe('Existing Vault slug to enrich with tags/vibe/rating/notes without re-capturing'),
    tags: z.array(z.string()).optional(),
    vibe: z.string().optional(),
    category: z
        .string()
        .optional()
        .describe('Primary native vertical: web3, ai, saas, devtools, fintech, studio, portfolio, ecommerce, food, hospitality, climate, healthcare, editorial, gaming, real-estate'),
    subcategories: z.array(z.string()).optional().describe('Optional secondary native verticals (e.g. ["web3"] on an AI+Web3 site)'),
    rating: z.number().int().min(1).max(5).optional(),
    favorite: z.boolean().optional(),
    notes: z.array(z.string()).optional(),
    full_capture: z.boolean().optional().default(false),
}, async (p) => {
    if (p.slug && !p.url && !p.capture_dir) {
        return jsonOut(await updateVaultMetadata({
            slug: p.slug,
            tags: p.tags,
            vibe: p.vibe,
            category: p.category,
            subcategories: p.subcategories,
            rating: p.rating,
            favorite: p.favorite,
            notes: p.notes,
        }));
    }
    if (p.capture_dir) {
        return jsonOut(await ingestCaptureDirToVault({
            captureDir: p.capture_dir,
            slugOverride: p.slug,
            tags: p.tags,
            vibe: p.vibe,
            category: p.category,
            subcategories: p.subcategories,
            rating: p.rating,
            favorite: p.favorite,
            notes: p.notes,
        }));
    }
    if (!p.url) {
        throw new Error('Provide `url`, `capture_dir`, or an existing `slug`.');
    }
    const res = await runCapture({
        url: p.url,
        modes: p.full_capture
            ? { zip: false }
            : {
                dom: true,
                designSystem: true,
                animations: true,
                scrollMotion: true,
                interactions: true,
                webgl: true,
                screenshots: true,
                assets: false,
                coverage: false,
                responsive: false,
                sourceMaps: false,
                zip: false,
            },
    });
    // Ensure capture is saved in Vault (supports custom slugOverride & localhost URLs skipped by auto-log)
    const targetSlug = p.slug ? p.slug : slugifyUrl(p.url);
    const existing = p.slug ? null : await loadVaultEntry(targetSlug);
    const vaultEntry = existing
        ? { slug: targetSlug }
        : await ingestCaptureDirToVault({ captureDir: res.outDir, slugOverride: p.slug });
    const updated = p.tags || p.vibe || p.category || p.subcategories || p.rating !== undefined || p.favorite !== undefined || p.notes
        ? await updateVaultMetadata({
            slug: vaultEntry.slug,
            tags: p.tags,
            vibe: p.vibe,
            category: p.category,
            subcategories: p.subcategories,
            rating: p.rating,
            favorite: p.favorite,
            notes: p.notes,
        })
        : null;
    return jsonOut({ saved: true, slug: vaultEntry.slug, captureOutDir: res.outDir, ...(updated ? { metadata: updated } : {}) });
});
server.tool('sitecraft_vault_get', 'Retrieve the complete memorized structural dossier and persistent thumbnail paths for a single site in ~/.sitecraft/vault/ by slug.', { slug: z.string().min(1) }, async ({ slug }) => {
    const entry = await loadVaultEntry(slug);
    if (!entry)
        throw new Error(`Vault entry '${slug}' not found. Run sitecraft_vault_search to list available slugs.`);
    return jsonOut(entry);
});
server.tool('sitecraft_vault_search', 'Search all memorized reference websites in ~/.sitecraft/vault/ by query, tags, category, stack (GSAP/Lenis/Three.js/Tailwind), mode (dark/light), WebGL, GSAP, min_rating, or favorites_only.', {
    query: z.string().optional(),
    tags: z.array(z.string()).optional(),
    category: z.string().optional(),
    stack: z.string().optional(),
    mode: z.enum(['dark', 'light']).optional(),
    has_webgl: z.boolean().optional(),
    has_gsap: z.boolean().optional(),
    min_rating: z.number().int().min(1).max(5).optional(),
    favorites_only: z.boolean().optional(),
    detail: z.enum(['summary', 'full']).optional().default('summary'),
    limit: z.number().int().min(1).max(200).optional().default(25),
}, async (p) => jsonOut(await searchVault(p)));
server.tool('sitecraft_vault_patterns', 'Mine cross-site reusable design & engineering patterns across the entire Reference Vault: heroes, typography, colors, gradients, spacing, gsap-motion, webgl-shaders, micro-interactions, or stacks.', {
    category: z.enum([
        'heroes',
        'typography',
        'colors',
        'gradients',
        'spacing',
        'gsap-motion',
        'webgl-shaders',
        'micro-interactions',
        'stacks',
    ]),
    mode: z.enum(['dark', 'light']).optional(),
    site_category: z
        .string()
        .optional()
        .describe('Filter patterns to a native site vertical (e.g. web3, ai, saas, devtools, food, hospitality, climate, studio, ecommerce)'),
    limit: z.number().int().min(1).max(100).optional().default(25),
}, async (p) => jsonOut(await queryVaultPatterns(p)));
server.tool('sitecraft_vault_compare', 'Compare 2–5 memorized Vault reference websites side by side on palette/WCAG contrast, typography scale, hero pattern, section cadence, GSAP/Lenis motion, and WebGL shader complexity.', {
    slugs: z.array(z.string().min(1)).min(2).max(5),
}, async ({ slugs }) => jsonOut(await compareVaultEntries(slugs)));
server.tool('sitecraft_vault_compose', 'Synthesize a high-budget, non-slop Architectural & Design Blueprint from memorized Vault references — outputting ready-to-drop Tailwind v4 @theme CSS, Google Fonts URL, WCAG contrast audit, layout cadence, GSAP/Lenis choreography, micro-interactions, and WebGL/shader DNA.', {
    brief: z.string().describe('What you are building (e.g. "AI fintech landing page with WebGL hero and editorial type")'),
    category: z
        .string()
        .optional()
        .describe('Explicit native site category to prioritize (auto-inferred from brief if omitted): web3, ai, saas, devtools, fintech, studio, portfolio, ecommerce, food, hospitality, climate, healthcare, editorial, gaming, real-estate'),
    mode: z.enum(['dark', 'light']).optional(),
    pick: z
        .object({
        tokens_from: z.string().optional().describe('Vault slug for palette & typography'),
        hero_from: z.string().optional().describe('Vault slug for hero & section cadence'),
        motion_from: z.string().optional().describe('Vault slug for GSAP/Lenis & micro-interactions'),
        webgl_from: z.string().optional().describe('Vault slug for WebGL/shader architecture'),
    })
        .optional(),
}, async (p) => jsonOut(await composeBlueprintFromVault({
    brief: p.brief,
    category: p.category,
    mode: p.mode,
    pick: p.pick
        ? {
            tokensFrom: p.pick.tokens_from,
            heroFrom: p.pick.hero_from,
            motionFrom: p.pick.motion_from,
            webglFrom: p.pick.webgl_from,
        }
        : undefined,
})));
server.tool('sitecraft_vault_manage', 'Curate the Reference Vault and its self-improving user taste memory: `stats` (coverage), `categories` (15 native verticals + counts/gaps), `update` (site metadata), `delete` (remove site), `learn_preference` (persist a category-scoped user taste preference with selective whenToApply/avoidWhen guards), `list_preferences` (retrieve learned preferences for a category), or `delete_preference` (remove a preference).', {
    action: z.enum([
        'stats',
        'categories',
        'update',
        'delete',
        'learn_preference',
        'list_preferences',
        'delete_preference',
    ]),
    slug: z.string().optional(),
    tags: z.array(z.string()).optional(),
    remove_tags: z.array(z.string()).optional(),
    vibe: z.string().optional(),
    category: z.string().optional(),
    subcategories: z.array(z.string()).optional(),
    rating: z.number().int().min(1).max(5).optional(),
    favorite: z.boolean().optional(),
    notes: z.array(z.string()).optional(),
    preference_id: z.string().optional().describe('Deterministic ID for learn_preference or delete_preference'),
    rule: z.string().optional().describe('Actionable user taste/design preference to remember'),
    categories: z
        .array(z.string())
        .optional()
        .describe('Native vertical categories where this preference applies (e.g. ["web3", "devtools", "ai"])'),
    area: z
        .enum(['hero', 'navbar', 'buttons', 'typography', 'layout', 'motion', 'interactive', 'footer', 'colors', 'general'])
        .optional(),
    when_to_apply: z.string().optional().describe('Selective condition for when to apply this preference (prevents spamming)'),
    avoid_when: z.string().optional().describe('Guard describing when NOT to force this preference'),
    source_example: z.string().optional().describe('Concrete session example where the user expressed this taste'),
    confidence: z.enum(['confirmed', 'observed']).optional(),
}, async (p) => {
    if (p.action === 'stats')
        return jsonOut(await getVaultStats());
    if (p.action === 'categories')
        return jsonOut(await listVaultCategories());
    if (p.action === 'list_preferences') {
        return jsonOut(await listVaultPreferences({ category: p.category, area: p.area }));
    }
    if (p.action === 'delete_preference') {
        if (!p.preference_id)
            throw new Error(`Action 'delete_preference' requires \`preference_id\`.`);
        return jsonOut(await deleteVaultPreference(p.preference_id));
    }
    if (p.action === 'learn_preference') {
        if (!p.rule || !p.when_to_apply || !p.categories?.length) {
            throw new Error(`Action 'learn_preference' requires \`rule\`, \`when_to_apply\`, and \`categories\` (e.g. ["web3", "devtools"]).`);
        }
        return jsonOut(await saveVaultPreference({
            id: p.preference_id,
            rule: p.rule,
            categories: p.categories,
            area: p.area,
            whenToApply: p.when_to_apply,
            avoidWhen: p.avoid_when,
            sourceExample: p.source_example,
            confidence: p.confidence,
        }));
    }
    if (!p.slug)
        throw new Error(`Action '${p.action}' requires \`slug\`.`);
    if (p.action === 'delete')
        return jsonOut(await deleteVaultEntry(p.slug));
    return jsonOut(await updateVaultMetadata({
        slug: p.slug,
        tags: p.tags,
        remove_tags: p.remove_tags,
        vibe: p.vibe,
        category: p.category,
        subcategories: p.subcategories,
        rating: p.rating,
        favorite: p.favorite,
        notes: p.notes,
    }));
});
// ==================== 65–68: SECONDARY FIGMA INTEGRATION (PRE-BUILD DESIGN ITERATION) ====================
server.tool('sitecraft_figma_inspect', 'Inspect a Figma design file or node (via FIGMA_TOKEN REST API or boxd `run figma`) to extract frames, OKLCH palette, and typography before building.', {
    url_or_key: z.string().min(3).describe('Figma URL (figma.com/design/...) or raw file_key'),
    node_id: z.string().optional().describe('Optional node ID (e.g. "1:2" or "1-2")'),
    token: z.string().optional().describe('Optional explicit Figma personal access token'),
    depth: z.number().int().min(1).max(6).optional().default(2),
}, async (p) => jsonOut(await inspectFigmaFile(p)));
server.tool('sitecraft_figma_export_tokens', 'Export any memorized Vault reference (`vault_slug`) or SiteCraft Design System (`design_system_id`) into a Figma-ready W3C DTCG / Tokens Studio JSON file + WCAG contrast audit.', {
    vault_slug: z.string().optional(),
    design_system_id: z.string().optional(),
    out_path: z.string().optional(),
}, async (p) => jsonOut(await exportFigmaTokens(p)));
server.tool('sitecraft_figma_iterate', 'Pre-build Figma design iteration studio (works offline, zero auth): generates 3 editable Figma-pasteable 1440x900 SVG artboards (grouped Header/Hero/ProofCards layers) + a rendered Playwright PNG side-by-side comparison board from Vault references so you can iterate visual directions before writing code.', {
    brand: z.string().min(1),
    headline: z.string().min(1),
    subhead: z.string().min(1),
    cta: z.string().optional(),
    vault_slugs: z.array(z.string()).max(3).optional().describe('Optional 1–3 Vault slugs to base directions on'),
    out_dir: z.string().optional(),
}, async (p) => jsonOut(await iterateFigmaDirections(p)));
server.tool('sitecraft_figma_comment', 'Read (`list`) or post (`post`) design-review comments onto a Figma file or specific node (via FIGMA_TOKEN REST API or boxd `run figma`).', {
    action: z.enum(['list', 'post']),
    url_or_key: z.string().min(3),
    message: z.string().optional(),
    node_id: z.string().optional(),
    token: z.string().optional(),
}, async (p) => jsonOut(await manageFigmaComments(p)));
async function start() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
start().catch((err) => {
    console.error('sitecraft-mcp error:', err);
    process.exit(1);
});
