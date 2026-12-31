import fs from 'node:fs/promises';
import path from 'node:path';
import { GRAPLE_ROOT, SITECRAFT_VAULT_ENTRIES_DIR } from '../paths.js';
export const GRAPLE_DNA_PATH = path.join(GRAPLE_ROOT, 'design-dna.json');
function hexToLum(hex) {
    const clean = hex.trim().replace(/^#/, '');
    if (!/^[0-9a-f]{6}$/i.test(clean))
        return null;
    const rgb = [0, 2, 4].map((i) => {
        const v = parseInt(clean.slice(i, i + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a, b) {
    if (!a || !b)
        return null;
    const l1 = hexToLum(a);
    const l2 = hexToLum(b);
    if (l1 === null || l2 === null)
        return null;
    return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}
function parsePx(raw) {
    if (!raw)
        return null;
    const m = String(raw).match(/([0-9.]+)\s*px/i);
    return m ? Number(m[1]) : null;
}
function classifyRadius(radii) {
    const nums = radii
        .map((r) => parsePx(r))
        .filter((n) => n !== null && n < 500);
    if (nums.length === 0)
        return 'sharp-editorial';
    const max = Math.max(...nums);
    if (max <= 4)
        return 'sharp-editorial';
    if (max <= 16)
        return 'tactile-rounded';
    return 'soft-pill-organic';
}
function cleanFontName(name) {
    if (!name)
        return null;
    // Strip hashed subset suffixes like "Saans VF-1156b2189454d62c"
    return name.replace(/-[0-9a-f]{10,}$/i, '').trim() || null;
}
function topCounts(items, limit = 6) {
    const map = new Map();
    for (const item of items) {
        if (!item)
            continue;
        map.set(item, (map.get(item) || 0) + 1);
    }
    return Array.from(map.entries())
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
}
function median(nums) {
    if (nums.length === 0)
        return null;
    const s = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return Number((s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid]).toFixed(2));
}
function summarizeSecret(dna) {
    const parts = [];
    parts.push(`${dna.mode} ${dna.category} canvas`);
    if (dna.colorFormula.background && dna.colorFormula.foreground) {
        const cr = dna.colorFormula.contrastRatio ? ` (${dna.colorFormula.contrastRatio}:1)` : '';
        parts.push(`${dna.colorFormula.background}/${dna.colorFormula.foreground}${cr}`);
    }
    if (dna.typographyFormula.displayFont) {
        const scale = dna.typographyFormula.scaleRatio ? ` at ${dna.typographyFormula.scaleRatio}x scale` : '';
        parts.push(`${dna.typographyFormula.displayFont} display${scale}`);
    }
    if (dna.layoutFormat.heroPattern) {
        parts.push(`${dna.layoutFormat.heroPattern} hero (${dna.layoutFormat.radiusSignature})`);
    }
    const motionBits = [];
    if (dna.motionSecret.hasLenis)
        motionBits.push('Lenis');
    if (dna.motionSecret.hasGsap)
        motionBits.push(`GSAP${dna.motionSecret.gsapPlugins.length ? ` [${dna.motionSecret.gsapPlugins.slice(0, 3).join('/')}]` : ''}`);
    if (dna.webglSecret.hasWebgl)
        motionBits.push(`WebGL${dna.webglSecret.customShaderCount ? ` (${dna.webglSecret.customShaderCount} custom shaders)` : ''}`);
    if (motionBits.length > 0)
        parts.push(motionBits.join(' + '));
    return parts.join(' · ');
}
export async function compileVaultDesignDNA() {
    const files = (await fs.readdir(SITECRAFT_VAULT_ENTRIES_DIR)).filter((f) => f.endsWith('.json') && f !== 'example.com.json').sort();
    const sites = [];
    for (const file of files) {
        try {
            const raw = await fs.readFile(path.join(SITECRAFT_VAULT_ENTRIES_DIR, file), 'utf8');
            const e = JSON.parse(raw);
            const design = e.design || {};
            const typo = e.typography || {};
            const layout = e.layout || {};
            const motion = e.motion || {};
            const webgl = e.webgl || {};
            const scaleArr = Array.isArray(typo.scale) ? typo.scale : [];
            const h1 = scaleArr.find((s) => String(s.tag || '').toLowerCase() === 'h1');
            const body = scaleArr.find((s) => /^(p|body)$/i.test(String(s.tag || '')));
            const h1Px = parsePx(h1?.fontSize);
            const bodyPx = parsePx(body?.fontSize) || 16;
            const scaleRatio = h1Px && bodyPx ? Number((h1Px / bodyPx).toFixed(2)) : null;
            const topRadii = (design.radii || []).slice(0, 5).map((r) => String(r?.value || '')).filter(Boolean);
            const topSpacing = (design.spacingScale || []).slice(0, 6).map((s) => String(s?.value || '')).filter(Boolean);
            const colors = Array.isArray(design.colors) ? design.colors : [];
            const bg = design.pageBackground || null;
            let fg = design.pageText || null;
            let cr = contrast(bg, fg);
            // Sanitize broken capture foregrounds (e.g. pageText == pageBackground from transparent overlays)
            if (bg && (!fg || (cr !== null && cr < 4.5))) {
                const lum = hexToLum(bg);
                if (lum !== null) {
                    fg = lum > 0.5 ? '#141413' : '#F2F1EC';
                    cr = contrast(bg, fg);
                }
            }
            const accents = colors
                .map((c) => String(c?.hex || ''))
                .filter((h) => /^#[0-9a-f]{6}$/i.test(h) && h.toUpperCase() !== String(bg || '').toUpperCase() && h.toUpperCase() !== String(fg || '').toUpperCase())
                .slice(0, 4);
            const partial = {
                slug: String(e.slug || file.replace(/\.json$/, '')),
                url: String(e.url || ''),
                category: String(e.category || 'general'),
                subcategories: Array.isArray(e.subcategories) ? e.subcategories : [],
                mode: String(e.mode || 'unknown'),
                rating: Number(e.rating || 3),
                favorite: Boolean(e.favorite),
                colorFormula: {
                    background: bg,
                    foreground: fg,
                    contrastRatio: cr,
                    accents,
                    gradientCount: Array.isArray(design.gradients) ? design.gradients.length : 0,
                    sampleGradients: (design.gradients || []).slice(0, 3).map((g) => String(g?.value || '')),
                },
                typographyFormula: {
                    displayFont: cleanFontName(typo.displayFont),
                    bodyFont: cleanFontName(typo.bodyFont),
                    monoFont: cleanFontName(typo.monoFont),
                    h1SizePx: h1Px,
                    bodySizePx: bodyPx,
                    scaleRatio,
                    h1LetterSpacing: h1?.letterSpacing || null,
                    licensedWarnings: Array.isArray(typo.licensedHostWarnings) ? typo.licensedHostWarnings : [],
                },
                layoutFormat: {
                    heroPattern: layout.heroPattern || null,
                    sectionCount: Array.isArray(layout.sections) ? layout.sections.length : 0,
                    sectionCadence: (layout.sections || []).slice(0, 8).map((s) => ({
                        tag: String(s?.tag || 'section'),
                        heightPx: s?.rect?.height ?? null,
                        display: String(s?.display || 'block'),
                    })),
                    breakpoints: Array.isArray(design.breakpointsDetected) ? design.breakpointsDetected : [],
                    radiusSignature: classifyRadius(topRadii),
                    topRadii,
                    topSpacing,
                },
                motionSecret: {
                    hasGsap: (motion.gsapPlugins || []).length > 0 || (motion.gsapDurations || []).length > 0,
                    hasLenis: Boolean(motion.lenisDetected),
                    lenisLerp: typeof motion.lenisOptions?.lerp === 'number' ? motion.lenisOptions.lerp : null,
                    gsapPlugins: Array.isArray(motion.gsapPlugins) ? motion.gsapPlugins : [],
                    easings: Array.isArray(motion.gsapEasings) ? motion.gsapEasings : [],
                    durationsSec: Array.isArray(motion.gsapDurations) ? motion.gsapDurations.filter((n) => typeof n === 'number' && n > 0 && n < 10) : [],
                    interactionCount: Array.isArray(motion.interactions) ? motion.interactions.length : 0,
                },
                webglSecret: {
                    hasWebgl: (webgl.contextsCount || 0) > 0,
                    engines: Array.isArray(webgl.enginesDetected) ? webgl.enginesDetected : [],
                    customShaderCount: Number(webgl.customShaderCount || 0),
                    postProcessingPasses: Array.isArray(webgl.postProcessingPasses) ? webgl.postProcessingPasses : [],
                    uniformCount: Array.isArray(webgl.shaderUniformNames) ? webgl.shaderUniformNames.length : 0,
                },
            };
            sites.push({ ...partial, designSecret: summarizeSecret(partial) });
        }
        catch {
            // skip corrupt file
        }
    }
    // Build per-category distilled playbooks
    const categories = Array.from(new Set(sites.map((s) => s.category))).sort();
    const byCategory = {};
    for (const cat of categories) {
        const group = sites.filter((s) => s.category === cat);
        const modeSplit = {};
        for (const s of group)
            modeSplit[s.mode] = (modeSplit[s.mode] || 0) + 1;
        const fontPairs = group
            .map((s) => (s.typographyFormula.displayFont ? `${s.typographyFormula.displayFont} / ${s.typographyFormula.bodyFont || 'same'}` : ''))
            .filter(Boolean);
        const scaleRatios = group.map((s) => s.typographyFormula.scaleRatio).filter((n) => n !== null);
        const durations = group.flatMap((s) => s.motionSecret.durationsSec);
        byCategory[cat] = {
            count: group.length,
            modeSplit,
            topFontPairings: topCounts(fontPairs, 5).map((x) => ({ pair: x.value, count: x.count })),
            topColorPairs: group
                .filter((s) => s.colorFormula.background && s.colorFormula.foreground)
                .slice(0, 5)
                .map((s) => ({
                bg: s.colorFormula.background,
                fg: s.colorFormula.foreground,
                contrast: s.colorFormula.contrastRatio,
                from: s.slug,
            })),
            heroPatterns: topCounts(group.map((s) => s.layoutFormat.heroPattern || ''), 5).map((x) => ({ pattern: x.value, count: x.count })),
            avgScaleRatio: scaleRatios.length ? Number((scaleRatios.reduce((a, b) => a + b, 0) / scaleRatios.length).toFixed(2)) : null,
            topGsapPlugins: topCounts(group.flatMap((s) => s.motionSecret.gsapPlugins), 5).map((x) => x.value),
            topEasings: topCounts(group.flatMap((s) => s.motionSecret.easings), 5).map((x) => x.value),
            medianDurationSec: median(durations),
            webglRate: Number((group.filter((s) => s.webglSecret.hasWebgl).length / group.length).toFixed(2)),
        };
    }
    const radiusDist = {};
    for (const s of sites)
        radiusDist[s.layoutFormat.radiusSignature] = (radiusDist[s.layoutFormat.radiusSignature] || 0) + 1;
    const compiled = {
        compiledAt: new Date().toISOString(),
        totalSites: sites.length,
        sites,
        byCategory,
        globalStats: {
            topFontPairings: topCounts(sites.map((s) => (s.typographyFormula.displayFont ? `${s.typographyFormula.displayFont} / ${s.typographyFormula.bodyFont || 'same'}` : '')).filter(Boolean), 10).map((x) => ({ pair: x.value, count: x.count })),
            topHeroPatterns: topCounts(sites.map((s) => s.layoutFormat.heroPattern || ''), 8).map((x) => ({ pattern: x.value, count: x.count })),
            topGsapPlugins: topCounts(sites.flatMap((s) => s.motionSecret.gsapPlugins), 8).map((x) => ({ plugin: x.value, count: x.count })),
            topEasings: topCounts(sites.flatMap((s) => s.motionSecret.easings), 8).map((x) => ({ easing: x.value, count: x.count })),
            radiusDistribution: radiusDist,
        },
    };
    await fs.mkdir(GRAPLE_ROOT, { recursive: true });
    await fs.writeFile(GRAPLE_DNA_PATH, JSON.stringify(compiled, null, 2), 'utf8');
    return compiled;
}
export async function loadCompiledDesignDNA() {
    try {
        const raw = await fs.readFile(GRAPLE_DNA_PATH, 'utf8');
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
