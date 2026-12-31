import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import { runCapture } from '../capture/captureEngine.js';
const PROJECTS_ROOT = '/tmp/sitecraft-design-projects';
// ==================== EXACT OKLCH, RGB, HSL & WCAG 2.1 COLOR MATH ====================
export function parseHex(hex) {
    const clean = hex.trim().replace(/^#/, '');
    if (clean.length === 3) {
        return [
            parseInt(clean[0] + clean[0], 16),
            parseInt(clean[1] + clean[1], 16),
            parseInt(clean[2] + clean[2], 16),
        ];
    }
    if (clean.length === 6) {
        return [
            parseInt(clean.slice(0, 2), 16),
            parseInt(clean.slice(2, 4), 16),
            parseInt(clean.slice(4, 6), 16),
        ];
    }
    return null;
}
export function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return ('#' +
        clamp(r).toString(16).padStart(2, '0') +
        clamp(g).toString(16).padStart(2, '0') +
        clamp(b).toString(16).padStart(2, '0')).toUpperCase();
}
export function hslToHex(h, s, l) {
    const sn = s / 100;
    const ln = l / 100;
    const c = (1 - Math.abs(2 * ln - 1)) * sn;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = ln - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60)
        [r, g, b] = [c, x, 0];
    else if (h < 120)
        [r, g, b] = [x, c, 0];
    else if (h < 180)
        [r, g, b] = [0, c, x];
    else if (h < 240)
        [r, g, b] = [0, x, c];
    else if (h < 300)
        [r, g, b] = [x, 0, c];
    else
        [r, g, b] = [c, 0, x];
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
function linearToSrgb(c) {
    const clamped = Math.max(0, Math.min(1, c));
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}
export function oklabToHex(L, a, b) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    return rgbToHex(linearToSrgb(r) * 255, linearToSrgb(g) * 255, linearToSrgb(bl) * 255);
}
export function oklchToHex(L, C, H) {
    const rad = (H * Math.PI) / 180;
    return oklabToHex(L, C * Math.cos(rad), C * Math.sin(rad));
}
export function parseAnyCssColorToHex(raw) {
    const s = raw.trim();
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) {
        const rgb = parseHex(s);
        return rgb ? rgbToHex(rgb[0], rgb[1], rgb[2]) : null;
    }
    const rgbMatch = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
    if (rgbMatch) {
        return rgbToHex(parseFloat(rgbMatch[1]), parseFloat(rgbMatch[2]), parseFloat(rgbMatch[3]));
    }
    const hslMatch = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%/i);
    if (hslMatch) {
        return hslToHex(parseFloat(hslMatch[1]) % 360, parseFloat(hslMatch[2]), parseFloat(hslMatch[3]));
    }
    const okMatch = s.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i);
    if (okMatch) {
        const L = okMatch[2] === '%' ? parseFloat(okMatch[1]) / 100 : parseFloat(okMatch[1]);
        return oklchToHex(L, parseFloat(okMatch[3]), parseFloat(okMatch[4]));
    }
    const oklabMatch = s.match(/^oklab\(\s*([\d.]+)(%?)\s+([-+]?[\d.]+)\s+([-+]?[\d.]+)/i);
    if (oklabMatch) {
        const L = oklabMatch[2] === '%' ? parseFloat(oklabMatch[1]) / 100 : parseFloat(oklabMatch[1]);
        return oklabToHex(L, parseFloat(oklabMatch[3]), parseFloat(oklabMatch[4]));
    }
    const srgbMatch = s.match(/^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
    if (srgbMatch) {
        return rgbToHex(parseFloat(srgbMatch[1]) * 255, parseFloat(srgbMatch[2]) * 255, parseFloat(srgbMatch[3]) * 255);
    }
    return null;
}
function srgbToLinear(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
export function hexToOklch(hex) {
    const rgb = parseHex(hex);
    if (!rgb)
        return { l: 0, c: 0, h: 0, css: 'oklch(0 0 0)' };
    const r = srgbToLinear(rgb[0]);
    const g = srgbToLinear(rgb[1]);
    const b = srgbToLinear(rgb[2]);
    const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
    const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const bOk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
    const C = Math.sqrt(a * a + bOk * bOk);
    let H = (Math.atan2(bOk, a) * 180) / Math.PI;
    if (H < 0)
        H += 360;
    if (C < 0.0005)
        H = 0;
    const lR = Number(L.toFixed(4));
    const cR = Number(C.toFixed(4));
    const hR = Number(H.toFixed(1));
    return { l: lR, c: cR, h: hR, css: `oklch(${lR} ${cR} ${hR})` };
}
export function relativeLuminance(rgb) {
    const [r, g, b] = rgb.map(srgbToLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function wcagContrast(hexA, hexB) {
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    if (!a || !b)
        return 1;
    const la = relativeLuminance(a);
    const lb = relativeLuminance(b);
    const lighter = Math.max(la, lb);
    const darker = Math.min(la, lb);
    return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
export function googleFontsLinkFor(fonts) {
    const unique = Array.from(new Set([fonts.display, fonts.body, fonts.mono].filter(Boolean)));
    const families = unique
        .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700`)
        .join('&');
    return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
export function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
export const DESIGN_SYSTEM_CATALOG = [
    {
        id: 'kinetic-obsidian-lime',
        name: 'Kinetic Obsidian & Acid Lime',
        vibe: 'High-craft creative studio, WebGL, developer tools, kinetic agency',
        tags: ['studio', 'agency', 'webgl', 'creative', 'developer', 'kinetic', 'lime', 'obsidian'],
        mode: 'dual',
        fonts: { display: 'Bebas Neue', body: 'Inter Tight', mono: 'JetBrains Mono' },
        radius: { sm: '4px', md: '10px', lg: '16px', pill: '9999px' },
        density: 'editorial',
        iconLibrary: 'lucide',
        palette: {
            bg: '#F2F3EE',
            surface: '#ECEEE7',
            surfaceRaised: '#FFFFFF',
            ink: '#0E100D',
            inkMuted: '#4A5045',
            accent: '#A6F016',
            accentInk: '#0E100D',
            border: '#D5D8CE',
            danger: '#DC2626',
            success: '#16A34A',
        },
    },
    {
        id: 'warm-craft-forest',
        name: 'Warm Craft & Deep Forest',
        vibe: 'Founder-led local services, trades, B2B growth studios, trustworthy conversion sites',
        tags: ['service', 'trades', 'growth', 'local', 'warm', 'cream', 'forest', 'conversion'],
        mode: 'light',
        fonts: { display: 'Bricolage Grotesque', body: 'Figtree', mono: 'IBM Plex Mono' },
        radius: { sm: '6px', md: '12px', lg: '20px', pill: '9999px' },
        density: 'comfortable',
        iconLibrary: 'lucide',
        palette: {
            bg: '#F4F1E8',
            surface: '#ECE7DA',
            surfaceRaised: '#FFFFFF',
            ink: '#0E2B1F',
            inkMuted: '#42564D',
            accent: '#C6F36B',
            accentInk: '#0E2B1F',
            border: '#D8D2C2',
            danger: '#C9382B',
            success: '#1C7C4D',
        },
    },
    {
        id: 'clinical-alabaster',
        name: 'Clinical Alabaster & Cobalt',
        vibe: 'Precision SaaS dashboards, analytics, developer platforms, fintech',
        tags: ['saas', 'dashboard', 'fintech', 'analytics', 'clean', 'b2b', 'minimal', 'enterprise'],
        mode: 'light',
        fonts: { display: 'Plus Jakarta Sans', body: 'Inter', mono: 'JetBrains Mono' },
        radius: { sm: '6px', md: '10px', lg: '14px', pill: '9999px' },
        density: 'compact',
        iconLibrary: 'lucide',
        palette: {
            bg: '#F8F9FB',
            surface: '#F1F3F7',
            surfaceRaised: '#FFFFFF',
            ink: '#111827',
            inkMuted: '#525C6E',
            accent: '#2563EB',
            accentInk: '#FFFFFF',
            border: '#E2E6EE',
            danger: '#DC2626',
            success: '#059669',
        },
    },
    {
        id: 'editorial-swiss-paper',
        name: 'Editorial Swiss Paper & Vermilion',
        vibe: 'Architecture, publishing, design studios, magazines, hardware portfolios',
        tags: ['editorial', 'swiss', 'architecture', 'portfolio', 'minimal', 'typography', 'red'],
        mode: 'light',
        fonts: { display: 'Space Grotesk', body: 'Instrument Sans', mono: 'IBM Plex Mono' },
        radius: { sm: '0px', md: '2px', lg: '4px', pill: '9999px' },
        density: 'editorial',
        iconLibrary: 'phosphor',
        palette: {
            bg: '#F5F4F0',
            surface: '#EAE8E1',
            surfaceRaised: '#FFFFFF',
            ink: '#141413',
            inkMuted: '#555450',
            accent: '#D63615',
            accentInk: '#FFFFFF',
            border: '#D4D1C8',
            danger: '#C81E1E',
            success: '#15803D',
        },
    },
    {
        id: 'terminal-phosphor',
        name: 'Terminal Carbon & Emerald',
        vibe: 'AI infrastructure, cybersecurity, CLI products, observability dashboards',
        tags: ['dark', 'ai', 'infra', 'security', 'cli', 'devtools', 'observability', 'terminal'],
        mode: 'dark',
        fonts: { display: 'Space Grotesk', body: 'Inter', mono: 'JetBrains Mono' },
        radius: { sm: '4px', md: '8px', lg: '12px', pill: '9999px' },
        density: 'compact',
        iconLibrary: 'tabler',
        palette: {
            bg: '#090B0E',
            surface: '#11151B',
            surfaceRaised: '#181E27',
            ink: '#F3F6FA',
            inkMuted: '#94A0B3',
            accent: '#22C55E',
            accentInk: '#052E16',
            border: '#232B36',
            danger: '#F87171',
            success: '#34D399',
        },
    },
    {
        id: 'luxury-warm-ivory',
        name: 'Architectural Ivory & Bronze',
        vibe: 'Real estate, hospitality, luxury retail, boutique ecommerce',
        tags: ['luxury', 'ecommerce', 'property', 'hotel', 'fashion', 'serif', 'warm'],
        mode: 'light',
        fonts: { display: 'Cormorant Garamond', body: 'DM Sans', mono: 'IBM Plex Mono' },
        radius: { sm: '2px', md: '6px', lg: '12px', pill: '9999px' },
        density: 'editorial',
        iconLibrary: 'phosphor',
        palette: {
            bg: '#FAF8F4',
            surface: '#F2EDE4',
            surfaceRaised: '#FFFFFF',
            ink: '#1C1917',
            inkMuted: '#5C554E',
            accent: '#8B5E34',
            accentInk: '#FFFFFF',
            border: '#E3DCD0',
            danger: '#B91C1C',
            success: '#2F6F4E',
        },
    },
    {
        id: 'consumer-coral-pop',
        name: 'Playful Chalk & Signal Coral',
        vibe: 'Consumer mobile apps, fintech retail, food/delivery, community products',
        tags: ['consumer', 'mobile', 'app', 'coral', 'friendly', 'retail', 'playful'],
        mode: 'light',
        fonts: { display: 'Outfit', body: 'Plus Jakarta Sans', mono: 'JetBrains Mono' },
        radius: { sm: '10px', md: '16px', lg: '24px', pill: '9999px' },
        density: 'comfortable',
        iconLibrary: 'lucide',
        palette: {
            bg: '#FFFDFB',
            surface: '#F7F3EE',
            surfaceRaised: '#FFFFFF',
            ink: '#18181B',
            inkMuted: '#575450',
            accent: '#C93B1B',
            accentInk: '#FFFFFF',
            border: '#EAE2DA',
            danger: '#E11D48',
            success: '#16A34A',
        },
    },
    {
        id: 'studio-midnight-amber',
        name: 'Midnight Graphite & Warm Amber',
        vibe: 'Audio hardware, 3D creative software, pro media tools, gaming dashboards',
        tags: ['dark', 'hardware', '3d', 'audio', 'media', 'gaming', 'pro', 'amber'],
        mode: 'dark',
        fonts: { display: 'Syne', body: 'Inter Tight', mono: 'JetBrains Mono' },
        radius: { sm: '4px', md: '8px', lg: '14px', pill: '9999px' },
        density: 'compact',
        iconLibrary: 'lucide',
        palette: {
            bg: '#0D0D0F',
            surface: '#16161A',
            surfaceRaised: '#1F1F25',
            ink: '#F5F5F7',
            inkMuted: '#9EA0AE',
            accent: '#F59E0B',
            accentInk: '#140D02',
            border: '#2B2B33',
            danger: '#EF4444',
            success: '#22C55E',
        },
    },
    {
        id: 'editorial-ink-cream',
        name: 'Editorial Ink & Warm Newsprint',
        vibe: 'Long-form publishing, research newsletters, legal/advisory studios, essays',
        tags: ['editorial', 'publishing', 'newsletter', 'writing', 'blog', 'serif', 'cream', 'legal'],
        mode: 'light',
        fonts: { display: 'Instrument Serif', body: 'Source Sans 3', mono: 'IBM Plex Mono' },
        radius: { sm: '2px', md: '4px', lg: '8px', pill: '9999px' },
        density: 'editorial',
        iconLibrary: 'phosphor',
        palette: {
            bg: '#FBF8F1',
            surface: '#F2ECE0',
            surfaceRaised: '#FFFFFF',
            ink: '#1A1815',
            inkMuted: '#5B554C',
            accent: '#1E40AF',
            accentInk: '#FFFFFF',
            border: '#DFD7C8',
            danger: '#B91C1C',
            success: '#15803D',
        },
    },
    {
        id: 'fintech-slate-indigo',
        name: 'Fintech Deep Slate & Precision Indigo',
        vibe: 'Banking, treasury, payments, crypto/trading terminals, CFO workspaces',
        tags: ['fintech', 'finance', 'banking', 'payments', 'trading', 'dark', 'dashboard', 'indigo'],
        mode: 'dark',
        fonts: { display: 'Plus Jakarta Sans', body: 'Inter', mono: 'JetBrains Mono' },
        radius: { sm: '6px', md: '10px', lg: '14px', pill: '9999px' },
        density: 'compact',
        iconLibrary: 'lucide',
        palette: {
            bg: '#0B1020',
            surface: '#121A30',
            surfaceRaised: '#1A2440',
            ink: '#F1F5F9',
            inkMuted: '#94A3B8',
            accent: '#4F46E5',
            accentInk: '#FFFFFF',
            border: '#253252',
            danger: '#F87171',
            success: '#34D399',
        },
    },
    {
        id: 'healthcare-sage-clean',
        name: 'Clinical Mist & Calm Sage',
        vibe: 'Healthcare, telehealth, wellness, biotech, patient portals, booking apps',
        tags: ['health', 'healthcare', 'medical', 'wellness', 'clinic', 'booking', 'calm', 'sage'],
        mode: 'light',
        fonts: { display: 'DM Sans', body: 'Inter', mono: 'IBM Plex Mono' },
        radius: { sm: '8px', md: '12px', lg: '18px', pill: '9999px' },
        density: 'comfortable',
        iconLibrary: 'lucide',
        palette: {
            bg: '#F7FAF8',
            surface: '#EDF4F0',
            surfaceRaised: '#FFFFFF',
            ink: '#10241B',
            inkMuted: '#476155',
            accent: '#0F766E',
            accentInk: '#FFFFFF',
            border: '#D5E3DB',
            danger: '#DC2626',
            success: '#15803D',
        },
    },
    {
        id: 'brutalist-mono-volt',
        name: 'Industrial Concrete & High-Contrast Volt',
        vibe: 'Experimental tools, music/events, streetwear ecommerce, bold developer launches',
        tags: ['brutalist', 'mono', 'bold', 'events', 'ecommerce', 'experimental', 'sharp', 'concrete'],
        mode: 'light',
        fonts: { display: 'Syne', body: 'IBM Plex Sans', mono: 'JetBrains Mono' },
        radius: { sm: '0px', md: '0px', lg: '0px', pill: '0px' },
        density: 'compact',
        iconLibrary: 'tabler',
        palette: {
            bg: '#EAEAE6',
            surface: '#DFDFD9',
            surfaceRaised: '#F6F6F2',
            ink: '#0A0A0A',
            inkMuted: '#454542',
            accent: '#111111',
            accentInk: '#D9FF00',
            border: '#1A1A1A',
            danger: '#D92626',
            success: '#15803D',
        },
    },
];
export function findDesignSystems(query, brief) {
    const needle = `${query} ${brief || ''}`.toLowerCase();
    const words = needle.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const scored = DESIGN_SYSTEM_CATALOG.map((sys) => {
        const hay = `${sys.id} ${sys.name} ${sys.vibe} ${sys.tags.join(' ')} ${sys.mode}`.toLowerCase();
        let score = 0;
        for (const w of words) {
            if (sys.tags.includes(w))
                score += 4;
            else if (hay.includes(w))
                score += 2;
        }
        return { sys, score };
    }).sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map(({ sys, score }) => ({
        id: sys.id,
        name: sys.name,
        vibe: sys.vibe,
        mode: sys.mode,
        score,
        fonts: sys.fonts,
        radius: sys.radius,
        accentHex: sys.palette.accent,
        accentOklch: hexToOklch(sys.palette.accent).css,
        bgHex: sys.palette.bg,
        inkHex: sys.palette.ink,
        inkOnBgContrast: wcagContrast(sys.palette.ink, sys.palette.bg),
        accentInkContrast: wcagContrast(sys.palette.accentInk, sys.palette.accent),
    }));
}
export function buildOklchTokenSheet(spec) {
    const entries = Object.entries(spec.palette).map(([name, hex]) => ({
        token: `--color-${name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`,
        hex,
        oklch: hexToOklch(hex).css,
    }));
    const cssVars = [
        ':root {',
        ...entries.map((e) => `  ${e.token}: ${e.oklch}; /* ${e.hex} */`),
        `  --font-display: "${spec.fonts.display}", sans-serif;`,
        `  --font-sans: "${spec.fonts.body}", system-ui, sans-serif;`,
        `  --font-mono: "${spec.fonts.mono}", ui-monospace, monospace;`,
        `  --radius-sm: ${spec.radius.sm};`,
        `  --radius-md: ${spec.radius.md};`,
        `  --radius-lg: ${spec.radius.lg};`,
        '}',
    ].join('\n');
    const contrastAudit = {
        inkOnBg: { ratio: wcagContrast(spec.palette.ink, spec.palette.bg), passAA: wcagContrast(spec.palette.ink, spec.palette.bg) >= 4.5 },
        inkMutedOnBg: { ratio: wcagContrast(spec.palette.inkMuted, spec.palette.bg), passAA: wcagContrast(spec.palette.inkMuted, spec.palette.bg) >= 4.5 },
        accentInkOnAccent: { ratio: wcagContrast(spec.palette.accentInk, spec.palette.accent), passAA: wcagContrast(spec.palette.accentInk, spec.palette.accent) >= 4.5 },
    };
    return { spec, googleFontsUrl: googleFontsLinkFor(spec.fonts), oklchTokens: entries, cssVars, contrastAudit };
}
/**
 * Extracts OKLCH tokens from a live URL OR raw CSS supporting #hex, rgb/rgba, hsl/hsla, and oklch().
 * Infers semantic roles from CSS property & custom property names (--bg, --fg, --accent, background, color).
 */
export async function extractOklchTokensFromUrlOrCss(params) {
    let hexes = [];
    let displayFont = 'Inter';
    let bodyFont = 'Inter';
    let radii = ['8px'];
    let observedPageBg = null;
    let observedPageText = null;
    const cssVars = {};
    if (params.url) {
        const cap = await runCapture({
            url: params.url,
            modes: {
                designSystem: true,
                assets: false,
                coverage: false,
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
        const ds = cap.designSystem;
        if (ds) {
            hexes = ds.colors;
            observedPageBg = ds.pageBackground || null;
            observedPageText = ds.pageText || null;
            Object.assign(cssVars, ds.cssVariables);
            const h1 = ds.fonts.scale.find((s) => s.tag === 'h1' || s.tag === 'h2');
            const p = ds.fonts.scale.find((s) => s.tag === 'p');
            if (h1)
                displayFont = h1.fontFamily.split(',')[0].replace(/["']/g, '').trim();
            if (p)
                bodyFont = p.fontFamily.split(',')[0].replace(/["']/g, '').trim();
            if (ds.radii.length > 0)
                radii = ds.radii.slice(0, 4).map((r) => r.value);
        }
    }
    else if (params.css) {
        const colorMap = new Map();
        const addColor = (hex, role) => {
            const prev = colorMap.get(hex);
            if (prev) {
                prev.count++;
                prev.roles.add(role);
            }
            else {
                colorMap.set(hex, { hex, roles: new Set([role]), count: 1 });
            }
        };
        for (const decl of params.css.matchAll(/([a-zA-Z0-9_-]+)\s*:\s*([^;{}]+)/g)) {
            const prop = decl[1].toLowerCase().trim();
            const val = decl[2].trim();
            if (prop.startsWith('--'))
                cssVars[prop] = val;
            if (prop.includes('font-display') || prop === 'font-family') {
                const fam = val.split(',')[0].replace(/["']/g, '').trim();
                if (fam) {
                    if (prop.includes('display'))
                        displayFont = fam;
                    else
                        bodyFont = fam;
                }
            }
            if (prop.includes('radius') && /^\d+(?:px|rem)$/.test(val)) {
                radii = Array.from(new Set([val, ...radii])).slice(0, 4);
            }
            const role = /bg|background|surface|canvas/.test(prop)
                ? 'background'
                : /accent|primary|brand|lime|cta/.test(prop)
                    ? 'accent'
                    : /fg|ink|text|^color$/.test(prop)
                        ? 'text'
                        : /border|line|divider/.test(prop)
                            ? 'border'
                            : 'css';
            const tokens = val.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\([^)]+\)|hsla?\([^)]+\)|oklch\([^)]+\)|oklab\([^)]+\)|color\([^)]+\)/gi) ||
                [];
            for (const tok of tokens) {
                const hex = parseAnyCssColorToHex(tok);
                if (hex) {
                    addColor(hex, role);
                    if (!observedPageBg && (prop === '--bg' || prop === '--color-bg' || prop === 'background' || prop === 'background-color')) {
                        observedPageBg = hex;
                    }
                    if (!observedPageText && (prop === '--fg' || prop === '--ink' || prop === '--color-ink' || prop === 'color')) {
                        observedPageText = hex;
                    }
                }
            }
        }
        hexes = Array.from(colorMap.values())
            .sort((a, b) => b.count - a.count)
            .map((c) => ({ hex: c.hex, roles: Array.from(c.roles), count: c.count }));
    }
    const enriched = hexes.slice(0, 16).map((c) => {
        const ok = hexToOklch(c.hex);
        return { ...c, oklch: ok.css, lightness: ok.l, chroma: ok.c, hue: ok.h };
    });
    const explicitAccent = enriched.find((c) => c.roles.includes('accent'));
    const chromatic = enriched.filter((c) => c.chroma >= 0.06);
    const isFlatBrand = !explicitAccent && chromatic.length === 0;
    const accent = explicitAccent?.hex || chromatic[0]?.hex || '#2563EB';
    // Prefer actual body/html background, then bg-only colors, then highest-count background color
    const bg = observedPageBg ||
        enriched.find((c) => c.roles.includes('background') && !c.roles.includes('text'))?.hex ||
        enriched.find((c) => c.roles.includes('background'))?.hex ||
        enriched[0]?.hex ||
        '#F8F9FB';
    const ink = (observedPageText && wcagContrast(observedPageText, bg) >= 4.5 ? observedPageText : null) ||
        enriched.find((c) => c.roles.includes('text') && wcagContrast(c.hex, bg) >= 4.5)?.hex ||
        enriched.find((c) => c.hex !== bg && wcagContrast(c.hex, bg) >= 4.5)?.hex ||
        (hexToOklch(bg).l > 0.5 ? '#111315' : '#F4F4F5');
    return {
        name: params.name || params.url || 'extracted-brand',
        isFlatBrand,
        recommendation: isFlatBrand
            ? 'Extracted brand is monochrome/flat — pair with a curated system via sitecraft_design_find_system.'
            : 'Distinct brand palette detected — preserve these OKLCH tokens.',
        fonts: { display: displayFont, body: bodyFont },
        radii,
        semanticTokens: {
            bg: { hex: bg, oklch: hexToOklch(bg).css },
            ink: { hex: ink, oklch: hexToOklch(ink).css, contrastOnBg: wcagContrast(ink, bg) },
            accent: { hex: accent, oklch: hexToOklch(accent).css },
        },
        paletteOklch: enriched,
        cssVariables: cssVars,
    };
}
export async function createCustomDesignProject(params) {
    await fs.mkdir(PROJECTS_ROOT, { recursive: true });
    const projectId = `ds_${crypto.randomBytes(4).toString('hex')}`;
    const base = DESIGN_SYSTEM_CATALOG.find((s) => s.id === params.baseDesignSystemId) ||
        DESIGN_SYSTEM_CATALOG.find((s) => s.id === findDesignSystems(params.prompt)[0]?.id) ||
        DESIGN_SYSTEM_CATALOG[0];
    const spec = JSON.parse(JSON.stringify(base));
    spec.id = projectId;
    spec.name = params.prompt.slice(0, 60);
    if (params.corners === 'sharp')
        spec.radius = { sm: '0px', md: '2px', lg: '4px', pill: '9999px' };
    else if (params.corners === 'rounded')
        spec.radius = { sm: '10px', md: '16px', lg: '24px', pill: '9999px' };
    if (params.url || params.brandCss) {
        const ext = await extractOklchTokensFromUrlOrCss({ url: params.url, css: params.brandCss });
        spec.palette.bg = ext.semanticTokens.bg.hex;
        spec.palette.ink = ext.semanticTokens.ink.hex;
        if (!ext.isFlatBrand)
            spec.palette.accent = ext.semanticTokens.accent.hex;
        spec.fonts.display = ext.fonts.display;
        spec.fonts.body = ext.fonts.body;
    }
    if (params.accentHex) {
        const parsed = parseAnyCssColorToHex(params.accentHex);
        if (parsed)
            spec.palette.accent = parsed;
    }
    // Guarantee AA-compliant accentInk contrast on accent automatically
    const darkOnAccent = wcagContrast('#0E100D', spec.palette.accent);
    const lightOnAccent = wcagContrast('#FFFFFF', spec.palette.accent);
    spec.palette.accentInk = darkOnAccent >= lightOnAccent ? '#0E100D' : '#FFFFFF';
    const sheet = buildOklchTokenSheet(spec);
    await fs.writeFile(path.join(PROJECTS_ROOT, `${projectId}.json`), JSON.stringify(spec, null, 2), 'utf8');
    return { projectId, status: 'ready', ...sheet };
}
export async function getOrUpdateDesignConfig(params) {
    const file = path.join(PROJECTS_ROOT, `${params.projectId}.json`);
    const catalogMatch = DESIGN_SYSTEM_CATALOG.find((s) => s.id === params.projectId);
    let spec;
    try {
        spec = JSON.parse(await fs.readFile(file, 'utf8'));
    }
    catch {
        if (!catalogMatch)
            throw new Error(`Design project '${params.projectId}' not found.`);
        spec = JSON.parse(JSON.stringify(catalogMatch));
    }
    if (params.action === 'set' && params.overrides) {
        spec = {
            ...spec,
            ...params.overrides,
            palette: { ...spec.palette, ...(params.overrides.palette || {}) },
            fonts: { ...spec.fonts, ...(params.overrides.fonts || {}) },
            radius: { ...spec.radius, ...(params.overrides.radius || {}) },
        };
        await fs.mkdir(PROJECTS_ROOT, { recursive: true });
        await fs.writeFile(file, JSON.stringify(spec, null, 2), 'utf8');
    }
    return buildOklchTokenSheet(spec);
}
export async function getDesignSystemKit(params) {
    const sheet = await getOrUpdateDesignConfig({ action: 'get', projectId: params.id });
    const s = sheet.spec;
    const gFonts = googleFontsLinkFor(s.fonts);
    const tailwindV4Theme = `@import "tailwindcss";

@theme {
  --font-display: "${s.fonts.display}", sans-serif;
  --font-sans: "${s.fonts.body}", system-ui, sans-serif;
  --font-mono: "${s.fonts.mono}", ui-monospace, monospace;
  --color-bg: ${hexToOklch(s.palette.bg).css};
  --color-surface: ${hexToOklch(s.palette.surface).css};
  --color-surface-raised: ${hexToOklch(s.palette.surfaceRaised).css};
  --color-ink: ${hexToOklch(s.palette.ink).css};
  --color-ink-muted: ${hexToOklch(s.palette.inkMuted).css};
  --color-accent: ${hexToOklch(s.palette.accent).css};
  --color-accent-ink: ${hexToOklch(s.palette.accentInk).css};
  --color-border: ${hexToOklch(s.palette.border).css};
  --radius-sm: ${s.radius.sm};
  --radius-md: ${s.radius.md};
  --radius-lg: ${s.radius.lg};
}`;
    const htmlStarter = `<link rel="stylesheet" href="${gFonts}" />
<style>
${sheet.cssVars}
.sc-btn-primary { background: var(--color-accent); color: var(--color-accent-ink); padding: 11px 20px; border-radius: var(--radius-md); border: 0; font-family: var(--font-sans); font-weight: 600; cursor: pointer; }
.sc-btn-secondary { background: var(--color-surface); color: var(--color-ink); border: 1px solid var(--color-border); padding: 11px 20px; border-radius: var(--radius-md); font-family: var(--font-sans); font-weight: 600; cursor: pointer; }
.sc-card { background: var(--color-surface-raised); color: var(--color-ink); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 24px; }
</style>`;
    const reactPrimitives = `import React from 'react';

export function Button({ variant = 'primary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  const base = 'inline-flex items-center justify-center gap-2 min-h-10 font-medium transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] cursor-pointer disabled:opacity-50 disabled:pointer-events-none';
  const styles = {
    primary: 'bg-[var(--color-accent)] text-[var(--color-accent-ink)] px-5 py-2.5 rounded-[var(--radius-md)]',
    secondary: 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-border)] px-5 py-2.5 rounded-[var(--radius-md)]',
    ghost: 'text-[var(--color-ink)] hover:bg-[var(--color-surface)] px-3 py-2 rounded-[var(--radius-sm)]',
    danger: 'bg-[var(--color-danger)] text-white px-5 py-2.5 rounded-[var(--radius-md)]',
  };
  return <button className={\`\${base} \${styles[variant]} \${className}\`} {...props} />;
}

export function Card({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={\`bg-[var(--color-surface-raised)] text-[var(--color-ink)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-6 \${className}\`}>
      {children}
    </div>
  );
}

export function Field({ id, label, error, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string; hint?: string }) {
  const describedBy = error ? \`\${id}-err\` : hint ? \`\${id}-hint\` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-[var(--color-ink)]">{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={\`h-11 px-3.5 rounded-[var(--radius-md)] bg-[var(--color-surface-raised)] text-[var(--color-ink)] border \${error ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]\`}
        {...props}
      />
      {error && <p id={\`\${id}-err\`} role="alert" className="text-xs text-[var(--color-danger)]">{error}</p>}
      {!error && hint && <p id={\`\${id}-hint\`} className="text-xs text-[var(--color-ink-muted)]">{hint}</p>}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'accent' | 'success' | 'danger'; children: React.ReactNode }) {
  const tones = {
    neutral: 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-border)]',
    accent: 'bg-[var(--color-accent)] text-[var(--color-accent-ink)] border-transparent',
    success: 'bg-[var(--color-success)]/15 text-[var(--color-success)] border-[var(--color-success)]/30',
    danger: 'bg-[var(--color-danger)]/15 text-[var(--color-danger)] border-[var(--color-danger)]/30',
  };
  return <span className={\`inline-flex items-center px-2.5 py-0.5 text-xs font-medium border rounded-[var(--radius-sm)] \${tones[tone]}\`}>{children}</span>;
}

export function DataTable({ headers, rows }: { headers: string[]; rows: Array<Array<React.ReactNode>> }) {
  return (
    <div className="w-full overflow-x-auto border border-[var(--color-border)] rounded-[var(--radius-lg)] bg-[var(--color-surface-raised)]">
      <table className="w-full border-collapse text-sm text-left">
        <thead>
          <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]">
            {headers.map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-[var(--color-surface)]/60">
              {r.map((cell, j) => <td key={j} className="px-4 py-3 tabular-nums">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}`;
    return {
        id: s.id,
        name: s.name,
        target: params.target,
        googleFontsUrl: gFonts,
        contrastAudit: sheet.contrastAudit,
        cssVariables: sheet.cssVars,
        tailwindV4Theme,
        ...(params.target === 'html' ? { htmlStarter } : {}),
        ...(params.target === 'react' ? { reactPrimitives } : {}),
    };
}
export async function previewDesignSystem(id) {
    const sheet = await getOrUpdateDesignConfig({ action: 'get', projectId: id });
    const s = sheet.spec;
    const gFonts = googleFontsLinkFor(s.fonts);
    const outDir = `/tmp/sitecraft-preview-${s.id}`;
    await fs.mkdir(outDir, { recursive: true });
    const htmlPath = path.join(outDir, 'preview.html');
    const pngPath = path.join(outDir, 'preview.png');
    const swatches = sheet.oklchTokens
        .map((t) => `<div style="border:1px solid ${s.palette.border};border-radius:${s.radius.md};overflow:hidden;background:${s.palette.surfaceRaised}">
        <div style="height:64px;background:${t.hex}"></div>
        <div style="padding:10px;font-size:12px"><strong>${escapeHtml(t.token)}</strong><div style="opacity:.75;font-family:var(--font-mono);font-size:11px;margin-top:2px">${t.hex}<br/>${t.oklch}</div></div>
      </div>`)
        .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${gFonts}"><style>
    ${sheet.cssVars}
    body { margin:0; padding:48px; background:${s.palette.bg}; color:${s.palette.ink}; font-family:var(--font-sans); }
    h1 { font-family:var(--font-display); font-size:52px; margin:6px 0 8px; line-height:1.02; letter-spacing:-0.01em; }
    .grid { display:grid; grid-template-columns:repeat(5,1fr); gap:16px; margin-top:28px; }
    .btn { display:inline-block; padding:12px 22px; border-radius:${s.radius.md}; font-weight:600; text-decoration:none; }
  </style></head><body>
    <div style="font-size:12px;text-transform:uppercase;letter-spacing:.14em;color:${s.palette.inkMuted};font-family:var(--font-mono)">SiteCraft Design Specimen · ${escapeHtml(s.id)} · AA Ink ${sheet.contrastAudit.inkOnBg.ratio}:1</div>
    <h1>${escapeHtml(s.name)}</h1>
    <p style="color:${s.palette.inkMuted};max-width:60ch;font-size:16px;line-height:1.5">${escapeHtml(s.vibe)}</p>
    <div style="display:flex;gap:12px;margin-top:20px">
      <span class="btn" style="background:${s.palette.accent};color:${s.palette.accentInk}">Primary Action</span>
      <span class="btn" style="background:${s.palette.surface};color:${s.palette.ink};border:1px solid ${s.palette.border}">Secondary Action</span>
    </div>
    <div class="grid">${swatches}</div>
  </body></html>`;
    await fs.writeFile(htmlPath, html, 'utf8');
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
        await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => { });
        await page.waitForTimeout(300);
        await page.screenshot({ path: pngPath, fullPage: true });
    }
    finally {
        await browser.close();
    }
    return { id: s.id, name: s.name, htmlPath, pngPath, contrastAudit: sheet.contrastAudit };
}
