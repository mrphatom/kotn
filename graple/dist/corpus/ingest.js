import fs from 'node:fs/promises';
import path from 'node:path';
import { GRAPLE_SLOP_CORPUS_DIR, SITECRAFT_VAULT_ENTRIES_DIR } from '../paths.js';
function sanitizeSlug(raw) {
    return raw
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/[^a-z0-9.-]+/g, '--')
        .replace(/^-+|-+$/g, '')
        .slice(0, 96);
}
/**
 * Extracts discrete boolean design/structure signals from raw HTML/CSS/JS text
 * OR from a SiteCraft Vault entry JSON so human and slop sites live in the exact
 * same feature space for contrastive lift scoring.
 */
export function extractFeaturesFromCode(code) {
    const f = new Set();
    if (/bg-clip-text[\s\S]{0,100}text-transparent|background-clip\s*:\s*text/i.test(code))
        f.add('gradient-text-h1');
    if (/blur-\[?(8|9|[1-9]\d)px\]?|blur-(2xl|3xl)[\s\S]{0,120}(purple|violet|indigo|fuchsia|cyan)/i.test(code))
        f.add('glow-blob');
    if (/from-(purple|violet|indigo)-(500|600|700)\s+(via-\S+\s+)?to-(pink|fuchsia|cyan|blue)-(400|500|600)/i.test(code))
        f.add('purple-cyan-gradient');
    if (/animate-pulse[\s\S]{0,80}(rounded-full|badge|pill)|rounded-full[\s\S]{0,80}animate-pulse/i.test(code))
        f.add('eyebrow-pulsing-dot');
    if (/grid-cols-3[\s\S]{0,400}(lucide|svg|Icon)[\s\S]{0,200}rounded-(xl|2xl|3xl)/i.test(code))
        f.add('generic-3-icon-cards');
    if (/backdrop-blur-(lg|xl|2xl|3xl)/i.test(code))
        f.add('heavy-glassmorphism');
    if (/font-family\s*:\s*['"]?Inter['"]?/i.test(code))
        f.add('font-inter');
    if (/revolutionize your|unleash the power|next-generation ai-powered|seamless integration/i.test(code))
        f.add('hollow-ai-copy');
    if (/[\u{1F680}\u{2728}\u{1F525}\u{1F4A1}\u{26A1}\u{1F3AF}]/u.test(code))
        f.add('emoji-ui-icon');
    if (/shadow-\[(0_0_|0px_0px_)\d+px_/i.test(code))
        f.add('neon-drop-shadow');
    if (/ScrollTrigger|data-scroll|lenis/i.test(code))
        f.add('scroll-choreography');
    if (/THREE\.|WebGL|ShaderMaterial|@react-three/i.test(code))
        f.add('webgl-scene');
    if (/clamp\(/i.test(code))
        f.add('fluid-clamp-type');
    return Array.from(f).sort();
}
export function extractFeaturesFromVaultEntry(entry) {
    const f = new Set();
    const design = entry.design || {};
    const typo = entry.typography || {};
    const motion = entry.motion || {};
    const webgl = entry.webgl || {};
    const tags = Array.isArray(entry.tags) ? entry.tags : [];
    const displayFont = String(typo.displayFont || '');
    if (/\binter\b/i.test(displayFont))
        f.add('font-inter');
    const grads = (design.gradients || []).map((g) => String(g?.value || '')).join(' ');
    if (/(purple|violet|indigo|#7c3aed|#8b5cf6|#6366f1)/i.test(grads) && /(cyan|pink|fuchsia|#06b6d4|#ec4899)/i.test(grads)) {
        f.add('purple-cyan-gradient');
    }
    if (motion.lenisDetected || (motion.gsapPlugins || []).length > 0)
        f.add('scroll-choreography');
    if ((webgl.contextsCount || 0) > 0 || (webgl.customShaderCount || 0) > 0)
        f.add('webgl-scene');
    if (tags.includes('gradients'))
        f.add('has-gradients');
    if (tags.includes('dark') || entry.mode === 'dark')
        f.add('dark-mode');
    const scaleStr = JSON.stringify(typo.scale || []);
    if (/clamp\(/i.test(scaleStr))
        f.add('fluid-clamp-type');
    return {
        slug: String(entry.slug || sanitizeSlug(entry.url || 'unknown')),
        url: String(entry.url || ''),
        category: String(entry.category || 'general'),
        capturedAt: String(entry.updatedAt || new Date().toISOString()),
        features: Array.from(f).sort(),
        source: 'human',
        metrics: {
            hasWebgl: (webgl.contextsCount || 0) > 0,
            hasGsap: (motion.gsapPlugins || []).length > 0,
            hasLenis: Boolean(motion.lenisDetected),
            displayFont,
            bodyFont: String(typo.bodyFont || ''),
            bgHex: String(design.pageBackground || ''),
            sectionCount: Array.isArray(entry.layout?.sections) ? entry.layout.sections.length : undefined,
        },
    };
}
export async function saveSlopEntry(vector) {
    if (!vector.url || !vector.url.trim()) {
        throw new Error('saveSlopEntry requires a non-empty url.');
    }
    await fs.mkdir(GRAPLE_SLOP_CORPUS_DIR, { recursive: true });
    const slug = vector.slug ? sanitizeSlug(vector.slug) : sanitizeSlug(vector.url);
    if (!slug) {
        throw new Error(`Could not derive valid slug from url: ${vector.url}`);
    }
    const filePath = path.join(GRAPLE_SLOP_CORPUS_DIR, `${slug}.json`);
    let mergedFeatures = vector.features;
    try {
        const existing = JSON.parse(await fs.readFile(filePath, 'utf8'));
        mergedFeatures = Array.from(new Set([...(existing.features || []), ...vector.features])).sort();
    }
    catch {
        // new entry
    }
    const full = {
        ...vector,
        slug,
        features: mergedFeatures,
        source: 'slop',
        capturedAt: vector.capturedAt || new Date().toISOString(),
    };
    await fs.writeFile(filePath, JSON.stringify(full, null, 2), 'utf8');
    return { slug, filePath };
}
export async function loadSlopCorpus() {
    try {
        const files = (await fs.readdir(GRAPLE_SLOP_CORPUS_DIR)).filter((f) => f.endsWith('.json'));
        const out = [];
        for (const file of files) {
            try {
                const raw = await fs.readFile(path.join(GRAPLE_SLOP_CORPUS_DIR, file), 'utf8');
                out.push(JSON.parse(raw));
            }
            catch { }
        }
        return out;
    }
    catch {
        return [];
    }
}
export async function loadHumanCorpusFromSiteCraft() {
    try {
        const files = (await fs.readdir(SITECRAFT_VAULT_ENTRIES_DIR)).filter((f) => f.endsWith('.json'));
        const out = [];
        for (const file of files) {
            if (file === 'example.com.json')
                continue;
            try {
                const raw = await fs.readFile(path.join(SITECRAFT_VAULT_ENTRIES_DIR, file), 'utf8');
                out.push(extractFeaturesFromVaultEntry(JSON.parse(raw)));
            }
            catch { }
        }
        return out;
    }
    catch {
        return [];
    }
}
/**
 * Curated candidate list of classic AI-slop generator footprints / patterns
 * for user-approved batch review before live Playwright ingestion.
 */
export const SLOP_CANDIDATE_PATTERNS = [
    'v0 / bolt / lovable default dark purple-cyan SaaS hero template',
    'centered eyebrow pill with animate-pulse dot + bg-clip-text headline + 2 rounded pills',
    '3 symmetric rounded-2xl feature cards with tinted Lucide icon squares',
    '4-column fake stats strip (10x / 99.9% / 50K+ / 24/7) with zero real source',
    'stacked backdrop-blur-xl cards with neon purple border glow',
];
