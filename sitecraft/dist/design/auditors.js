import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import { wcagContrast } from './designSystems.js';
async function waitForPreloader(page, maxMs = 3600) {
    const start = Date.now();
    while (Date.now() - start < maxMs) {
        const blocked = await page.evaluate(() => {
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
        if (!blocked)
            break;
        await page.waitForTimeout(300);
    }
}
// ==================== 1. REAL PLAYWRIGHT GEOMETRY, ALIGNMENT & WCAG 2.2 AUDITOR ====================
export async function inspectSpacingLive(params) {
    if (!params.url && !params.html) {
        throw new Error('inspectSpacingLive requires either `url` or `html`.');
    }
    const viewports = params.viewports || [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
    ];
    const grid = params.spacingScale ?? 4;
    const tol = params.tolerance ?? 1;
    const { browser } = await launchCraftBrowser({ headless: true });
    const viewportReports = [];
    try {
        for (const vp of viewports) {
            const page = await browser.newPage({ viewport: vp });
            if (params.url) {
                await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
                await page.waitForTimeout(1000);
                await waitForPreloader(page, 3600);
            }
            else if (params.html) {
                await page.setContent(params.html, { waitUntil: 'load' });
                await page.waitForTimeout(250);
            }
            const raw = await page.evaluate(({ isMobile, gridBase, tolerance }) => {
                const describeEl = (el) => {
                    const id = el.id ? `#${el.id}` : '';
                    const cls = typeof el.className === 'string' && el.className.trim()
                        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
                        : '';
                    return `${el.tagName.toLowerCase()}${id}${cls}`;
                };
                // Universal CSS Color 4 -> sRGB hex converter (handles rgb, rgba, oklab, oklch, lab, color(display-p3 ...))
                const colorCanvas = document.createElement('canvas');
                colorCanvas.width = 1;
                colorCanvas.height = 1;
                const colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
                const colorCache = new Map();
                const resolveCssColor = (rawColor) => {
                    if (!rawColor || rawColor === 'transparent' || rawColor === 'none')
                        return null;
                    if (colorCache.has(rawColor))
                        return colorCache.get(rawColor) ?? null;
                    const m = rawColor.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/);
                    if (m) {
                        const a = m[4] !== undefined ? (m[5] === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
                        if (a < 0.08) {
                            colorCache.set(rawColor, null);
                            return null;
                        }
                        const h = (n) => Math.max(0, Math.min(255, Math.round(parseFloat(n)))).toString(16).padStart(2, '0');
                        const val = { hex: `#${h(m[1])}${h(m[2])}${h(m[3])}`.toUpperCase(), a };
                        colorCache.set(rawColor, val);
                        return val;
                    }
                    if (!colorCtx)
                        return null;
                    try {
                        colorCtx.clearRect(0, 0, 1, 1);
                        colorCtx.fillStyle = 'rgba(0,0,0,0)';
                        colorCtx.fillStyle = rawColor;
                        colorCtx.fillRect(0, 0, 1, 1);
                        const px = colorCtx.getImageData(0, 0, 1, 1).data;
                        const a = px[3] / 255;
                        if (a < 0.08) {
                            colorCache.set(rawColor, null);
                            return null;
                        }
                        const val = {
                            hex: `#${px[0].toString(16).padStart(2, '0')}${px[1].toString(16).padStart(2, '0')}${px[2].toString(16).padStart(2, '0')}`.toUpperCase(),
                            a,
                        };
                        colorCache.set(rawColor, val);
                        return val;
                    }
                    catch {
                        colorCache.set(rawColor, null);
                        return null;
                    }
                };
                const resolveBgHex = (el) => {
                    let cur = el;
                    while (cur) {
                        const c = resolveCssColor(getComputedStyle(cur).backgroundColor);
                        if (c && c.a >= 0.6)
                            return c.hex;
                        cur = cur.parentElement;
                    }
                    const htmlBg = resolveCssColor(getComputedStyle(document.documentElement).backgroundColor);
                    return htmlBg ? htmlBg.hex : '#FFFFFF';
                };
                const isVisuallyClampedOut = (el, r) => {
                    if (r.width < 2 || r.height < 2)
                        return true;
                    // Ignore sr-only or 1px clipped helper controls
                    if (r.width <= 2 && r.height <= 2)
                        return true;
                    let parent = el.parentElement;
                    while (parent && parent !== document.body) {
                        const pcs = getComputedStyle(parent);
                        if (pcs.overflow === 'hidden' || pcs.overflowX === 'hidden' || pcs.overflowY === 'hidden') {
                            const pr = parent.getBoundingClientRect();
                            if (pr.width < 2 || pr.height < 2)
                                return true;
                            if (r.right <= pr.left || r.left >= pr.right || r.bottom <= pr.top || r.top >= pr.bottom)
                                return true;
                        }
                        parent = parent.parentElement;
                    }
                    return false;
                };
                const overflowX = document.documentElement.scrollWidth > window.innerWidth + 1;
                const findings = [];
                if (overflowX) {
                    findings.push({
                        severity: 'critical',
                        test: 'horizontal-overflow',
                        selector: 'html',
                        evidence: `scrollWidth (${document.documentElement.scrollWidth}px) exceeds innerWidth (${window.innerWidth}px)`,
                        fix: 'Constrain overflowing child width or set overflow-x: clip on section wrappers.',
                    });
                }
                // 1. Touch targets & interactive overlaps
                const interactive = Array.from(document.querySelectorAll('a, button, input:not([type="hidden"]), select, textarea, [role="button"]'));
                const rects = [];
                const minTarget = isMobile ? 40 : 28;
                const reportedSmallSel = new Set();
                let smallTargets = 0;
                for (const el of interactive.slice(0, 140)) {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05)
                        continue;
                    if (el.tagName === 'A' && cs.display === 'inline' && el.querySelector('button, div'))
                        continue;
                    const r = el.getBoundingClientRect();
                    if (isVisuallyClampedOut(el, r))
                        continue;
                    const sel = describeEl(el);
                    rects.push({ sel, r, el });
                    if ((r.width < minTarget || r.height < minTarget) && r.top >= 0 && r.top < window.innerHeight * 2) {
                        smallTargets++;
                        if (!reportedSmallSel.has(sel) && reportedSmallSel.size < 6) {
                            reportedSmallSel.add(sel);
                            findings.push({
                                severity: isMobile ? 'serious' : 'minor',
                                test: 'touch-target',
                                selector: sel,
                                evidence: `Interactive control is ${Math.round(r.width)}x${Math.round(r.height)}px (recommended >= ${minTarget}px)`,
                                fix: `Increase padding or min-height to >= ${minTarget}px.`,
                            });
                        }
                    }
                }
                let overlaps = 0;
                for (let i = 0; i < rects.length && overlaps < 5; i++) {
                    for (let j = i + 1; j < rects.length && overlaps < 5; j++) {
                        const a = rects[i];
                        const b = rects[j];
                        if (a.el.contains(b.el) || b.el.contains(a.el))
                            continue;
                        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                        const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                        if (ox > 4 && oy > 4) {
                            overlaps++;
                            findings.push({
                                severity: 'serious',
                                test: 'interactive-overlap',
                                selector: `${a.sel} <-> ${b.sel}`,
                                evidence: `Controls overlap by ${Math.round(ox)}x${Math.round(oy)}px`,
                                fix: 'Separate siblings with flex/grid gap or fix absolute positioning.',
                            });
                        }
                    }
                }
                // 2. Law of Common Region & Row Alignment Jitter
                let commonRegionIssues = 0;
                let alignmentJitterCount = 0;
                for (const box of Array.from(document.querySelectorAll('section, nav, header, footer, [class*="grid"], [class*="flex"]')).slice(0, 60)) {
                    const cs = getComputedStyle(box);
                    if (cs.display !== 'flex' && cs.display !== 'grid')
                        continue;
                    const gap = parseFloat(cs.rowGap || cs.gap || '0') || 0;
                    const padTop = parseFloat(cs.paddingTop || '0') || 0;
                    if (gap >= 16 && padTop > 0 && padTop < gap * 0.5 && commonRegionIssues < 3) {
                        commonRegionIssues++;
                        findings.push({
                            severity: 'minor',
                            test: 'common-region',
                            selector: describeEl(box),
                            evidence: `Container padding-top (${Math.round(padTop)}px) is less than half its inner gap (${Math.round(gap)}px).`,
                            fix: 'Keep container outer padding >= inner child gap so grouped elements read cleanly.',
                        });
                    }
                    if (cs.display === 'flex' && cs.flexDirection === 'row' && cs.alignItems === 'flex-start' && box.children.length >= 2 && alignmentJitterCount < 3) {
                        const tops = Array.from(box.children).slice(0, 6).map((c) => Math.round(c.getBoundingClientRect().top));
                        const spread = Math.max(...tops) - Math.min(...tops);
                        if (spread >= 2 && spread <= 7) {
                            alignmentJitterCount++;
                            findings.push({
                                severity: 'minor',
                                test: 'alignment-jitter',
                                selector: describeEl(box),
                                evidence: `Row children top edges drift by ${spread}px (${tops.join(', ')}px).`,
                                fix: 'Align sibling row items with items-center or items-baseline.',
                            });
                        }
                    }
                }
                // 3. Clipped text, wide line-measure (>92ch), and CSS Color 4 contrast sampling
                const contrastSamples = [];
                let clippedCount = 0;
                let wideMeasureCount = 0;
                const textEls = Array.from(document.querySelectorAll('h1, h2, h3, h4, p, a, button, li, span')).slice(0, 240);
                for (const el of textEls) {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1)
                        continue;
                    const txt = (el.textContent || '').trim();
                    if (txt.length < 2)
                        continue;
                    if (el.scrollWidth > el.clientWidth + 4 &&
                        (cs.overflowX === 'hidden' || cs.overflowX === 'clip') &&
                        cs.textOverflow !== 'ellipsis' &&
                        clippedCount < 5) {
                        const r = el.getBoundingClientRect();
                        if (r.width > 30 && r.height > 10) {
                            clippedCount++;
                            findings.push({
                                severity: 'serious',
                                test: 'text-clipping',
                                selector: describeEl(el),
                                evidence: `Text overflows container (${el.scrollWidth}px > ${el.clientWidth}px) without ellipsis: "${txt.slice(0, 40)}"`,
                                fix: 'Allow wrapping, reduce font-size on narrow screens, or widen container.',
                            });
                        }
                    }
                    // Line-length measure check for desktop prose paragraphs (> 92ch wide)
                    if (!isMobile && el.tagName === 'P' && txt.length >= 120 && wideMeasureCount < 3) {
                        const r = el.getBoundingClientRect();
                        const fsPx = parseFloat(cs.fontSize) || 16;
                        const estCharsPerLine = Math.round(r.width / (fsPx * 0.52));
                        if (estCharsPerLine > 95) {
                            wideMeasureCount++;
                            findings.push({
                                severity: 'minor',
                                test: 'line-measure',
                                selector: describeEl(el),
                                evidence: `Paragraph line length is ~${estCharsPerLine}ch (${Math.round(r.width)}px at ${fsPx}px) — exceeds comfortable 55–75ch reading measure.`,
                                fix: 'Add max-w-[65ch] to body prose containers.',
                            });
                        }
                    }
                    if (contrastSamples.length < 70 && el.children.length === 0) {
                        const fg = resolveCssColor(cs.color);
                        const bg = resolveBgHex(el);
                        if (fg && bg) {
                            contrastSamples.push({
                                sel: describeEl(el),
                                fg: fg.hex,
                                bg,
                                fontSize: parseFloat(cs.fontSize) || 16,
                                bold: parseInt(cs.fontWeight, 10) >= 700,
                                text: txt.slice(0, 35),
                            });
                        }
                    }
                }
                let offGridCount = 0;
                for (const sec of Array.from(document.querySelectorAll('section, header, footer, main > div')).slice(0, 20)) {
                    const cs = getComputedStyle(sec);
                    for (const p of [parseFloat(cs.paddingTop), parseFloat(cs.paddingBottom)]) {
                        if (p > 0) {
                            const rem = p % gridBase;
                            if (rem > tolerance && gridBase - rem > tolerance)
                                offGridCount++;
                        }
                    }
                }
                return {
                    overflowX,
                    findings,
                    contrastSamples,
                    metrics: {
                        interactiveCount: rects.length,
                        smallTargets,
                        overlaps,
                        clippedCount,
                        wideMeasureCount,
                        commonRegionIssues,
                        alignmentJitterCount,
                        offGridPaddingCount: offGridCount,
                        contrastSamplesChecked: contrastSamples.length,
                    },
                };
            }, { isMobile: vp.width <= 480, gridBase: grid, tolerance: tol });
            const findings = [...raw.findings];
            let lowContrastCount = 0;
            for (const s of raw.contrastSamples) {
                const ratio = wcagContrast(s.fg, s.bg);
                const isLarge = s.fontSize >= 24 || (s.fontSize >= 18.66 && s.bold);
                const floor = isLarge ? 3.0 : 4.5;
                if (ratio < floor && lowContrastCount < 8) {
                    lowContrastCount++;
                    findings.push({
                        severity: ratio < 3.0 ? 'critical' : 'serious',
                        test: 'wcag-contrast',
                        selector: s.sel,
                        evidence: `"${s.text}" contrast ${ratio}:1 (${s.fg} on ${s.bg}) below WCAG AA ${floor}:1`,
                        fix: `Darken foreground or lighten background to reach >= ${floor}:1.`,
                    });
                }
            }
            viewportReports.push({
                viewport: `${vp.width}x${vp.height}`,
                overflowX: raw.overflowX,
                findings,
                metrics: { ...raw.metrics, lowContrastCount },
            });
            await page.close();
        }
    }
    finally {
        await browser.close();
    }
    const allFindings = viewportReports.flatMap((v) => v.findings);
    const criticalCount = allFindings.filter((f) => f.severity === 'critical').length;
    const seriousCount = allFindings.filter((f) => f.severity === 'serious').length;
    return {
        source: params.url || 'inline-html',
        pass: criticalCount === 0 && seriousCount === 0,
        summary: { critical: criticalCount, serious: seriousCount, minor: allFindings.length - criticalCount - seriousCount },
        viewports: viewportReports,
    };
}
// ==================== 2. DETERMINISTIC 5-TEST COMPREHENSION + TEAM RULES + BLOCK TEST ====================
const VAGUE_CTA_LABELS = new Set([
    'continue',
    'submit',
    'ok',
    'got it',
    'click here',
    'learn more',
    'proceed',
    'next',
    'go',
    'yes',
]);
const AI_COPY_TELLS = [
    /it['’]s not [^,.]+,\s*it['’]s /i,
    /no [^,.]+,\s*no [^,.]+,\s*no /i,
    /\b(revolutionize|game[- ]changer|synergy|seamless(?:ly)?|delve|unleash|elevate your|supercharge your|cutting[- ]edge)\b/i,
];
const COMMON_ACRONYMS = new Set([
    'USA', 'USD', 'EUR', 'GBP', 'PDF', 'FAQ', 'URL', 'SEO', 'CSS', 'HTML', 'SMS', 'CTA', 'API', 'SDK', 'CLI', 'UI', 'UX', 'AI', 'SVG', 'PNG', 'JPG', 'CSV', 'XLSX', 'JSON', 'WCAG', 'KPI', 'ROI', 'B2B', 'B2C', 'SaaS', 'SAAS', 'ISO', 'UTC', 'EST', 'PST', 'IOS', 'MAC', 'RGB', 'HSL', 'OKLCH',
]);
async function loadTeamWordRules() {
    try {
        const p = path.join(os.homedir(), '.gemini', 'config', 'sitecraft-team-rules.md');
        const txt = await fs.readFile(p, 'utf8');
        const banned = [];
        const approved = [];
        for (const m of txt.matchAll(/banned(?:\s+words?)?:\s*([^\n]+)/gi)) {
            for (const w of m[1].split(',')) {
                const clean = w.trim().toLowerCase();
                if (clean.length > 1)
                    banned.push(clean);
            }
        }
        for (const m of txt.matchAll(/approved(?:\s+words?)?:\s*([^\n]+)/gi)) {
            for (const w of m[1].split(',')) {
                const clean = w.trim().toLowerCase();
                if (clean.length > 1)
                    approved.push(clean);
            }
        }
        return { banned, approved };
    }
    catch {
        return { banned: [], approved: [] };
    }
}
function isRecordLine(line) {
    const sepCount = (line.match(/[·|•—]/g) || []).length;
    return sepCount >= 2;
}
export async function checkComprehension(params) {
    const surface = params.surface ||
        (/phone|mobile|ios|android|expo|react native/i.test(params.screen)
            ? 'phone'
            : /slide|deck|presentation/i.test(params.screen)
                ? 'slide'
                : /journey map|service blueprint|document|spec|report/i.test(params.screen)
                    ? 'document'
                    : /dashboard|workspace|board|inbox|crm/i.test(params.screen)
                        ? 'workspace'
                        : 'screen');
    let headline = params.headline || '';
    const body = [...(params.body || [])];
    const actions = [...(params.actions || [])];
    const fields = [...(params.fields || [])];
    const findings = [];
    if (params.code) {
        const code = params.code;
        if (!headline) {
            const h = code.match(/<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/i);
            if (h)
                headline = h[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        }
        if (body.length === 0) {
            for (const m of code.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
                const txt = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                if (txt)
                    body.push(txt);
            }
        }
        if (actions.length === 0) {
            for (const m of code.matchAll(/<(?:button|Button|a\b[^>]*className=["'][^"']*(?:btn|button)[^"']*["'])[^>]*>([\s\S]*?)<\/(?:button|Button|a)>/gi)) {
                const rawInner = m[1];
                const txt = rawInner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                if (txt) {
                    actions.push(txt);
                }
                else if (!/aria-label=|title=/i.test(m[0])) {
                    findings.push({
                        severity: 'critical',
                        test: 'screenshot-test',
                        evidence: 'Icon-only button found without visible label or aria-label.',
                        fix: 'Add descriptive aria-label="..." or a short visible verb label.',
                    });
                }
            }
        }
        if (fields.length === 0) {
            for (const m of code.matchAll(/<label[^>]*>([\s\S]*?)<\/label>/gi)) {
                const txt = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                if (txt)
                    fields.push(txt);
            }
        }
        // Block density check per <section>/<article> block (or whole snippet)
        const blocks = Array.from(code.matchAll(/<(?:section|article)\b[^>]*>[\s\S]*?<\/(?:section|article)>/gi)).map((m) => m[0]);
        const blocksToCheck = blocks.length > 0 ? blocks : [code];
        for (let bi = 0; bi < blocksToCheck.length; bi++) {
            const blk = blocksToCheck[bi];
            const filledBtnMatches = blk.match(/(?:variant=["']primary["']|bg-(?:lime|blue|indigo|emerald|black|primary|accent)-\d{2,3})/g) || [];
            if (filledBtnMatches.length > 2) {
                findings.push({
                    severity: 'serious',
                    test: 'block-test',
                    evidence: `Block #${bi + 1} has ${filledBtnMatches.length} filled primary/accent surfaces competing for focus.`,
                    fix: 'Keep at most 1 filled primary CTA per card/hero block; demote secondary actions to outline/ghost.',
                });
            }
            const largeNumbers = blk.match(/(?:\$|€|£)\d[\d,]*(?:\.\d+)?/g) || [];
            if (largeNumbers.length > 3 && !/<table\b/i.test(blk)) {
                findings.push({
                    severity: 'minor',
                    test: 'block-test',
                    evidence: `Block #${bi + 1} stacks ${largeNumbers.length} prices/monetary figures (${largeNumbers.slice(0, 4).join(', ')}).`,
                    fix: 'Split pricing tiers into distinct cards or present tabular data in a clean table.',
                });
            }
        }
    }
    const teamRules = await loadTeamWordRules();
    const known = new Set([
        ...(params.knownTerms || []).map((t) => t.toLowerCase()),
        ...teamRules.approved,
    ]);
    // Exclude scanned record lines (2+ separators) from prose word count
    const proseBody = body.filter((line) => !isRecordLine(line));
    const allCopyLines = [headline, params.subtitle || '', ...proseBody].filter(Boolean);
    const fullText = allCopyLines.join(' ');
    const words = fullText.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    // Test 1: Screenshot test
    if (!headline.trim()) {
        findings.push({
            severity: 'critical',
            test: 'screenshot-test',
            evidence: 'Screen has no clear headline/title naming what the visitor is looking at.',
            fix: 'Add a concise headline naming the screen or primary job.',
        });
    }
    for (const act of actions) {
        const norm = act.trim().toLowerCase();
        if (VAGUE_CTA_LABELS.has(norm)) {
            findings.push({
                severity: 'serious',
                test: 'screenshot-test',
                evidence: `Vague action label "${act}" hides the concrete outcome.`,
                fix: `Rename "${act}" to state what happens when clicked (e.g., "Book a Fit Call", "Save Changes").`,
            });
        }
        if (surface === 'phone' && act.trim().split(/\s+/).length > 2) {
            findings.push({
                severity: 'serious',
                test: 'phone-test',
                evidence: `Phone button "${act}" exceeds the 2-word mobile button budget.`,
                fix: 'Shorten button label to 1–2 crisp words.',
            });
        }
    }
    // Test 2: Mom test (prose + navigation acronyms + long sentences + AI tells + team rules)
    const navText = (params.navigation || []).join(' ');
    const combinedForAcronyms = `${fullText} ${navText}`;
    const acronyms = Array.from(new Set(combinedForAcronyms.match(/\b[A-Z]{3,6}\b/g) || [])).filter((a) => !known.has(a.toLowerCase()) && !COMMON_ACRONYMS.has(a));
    if (acronyms.length > 0) {
        findings.push({
            severity: 'serious',
            test: 'mom-test',
            evidence: `Unexplained acronym(s) found: ${acronyms.join(', ')}`,
            fix: 'Spell out on first use or pass domain-expected terms in known_terms.',
        });
    }
    for (const line of proseBody) {
        for (const sentence of line.split(/[.!?]+/)) {
            const sw = sentence.trim().split(/\s+/).filter(Boolean).length;
            if (sw > 28) {
                findings.push({
                    severity: 'minor',
                    test: 'mom-test',
                    evidence: `Long sentence (${sw} words): "${sentence.trim().slice(0, 75)}..."`,
                    fix: 'Split into two crisp sentences (<= 22 words each).',
                });
            }
        }
        for (const rx of AI_COPY_TELLS) {
            if (rx.test(line)) {
                findings.push({
                    severity: 'minor',
                    test: 'mom-test',
                    evidence: `Generic AI-copy pattern detected in "${line.slice(0, 80)}..."`,
                    fix: 'Rewrite in plain, specific product language.',
                });
            }
        }
    }
    const lowerFull = `${fullText} ${navText} ${actions.join(' ')}`.toLowerCase();
    for (const bw of teamRules.banned) {
        if (lowerFull.includes(bw)) {
            findings.push({
                severity: 'serious',
                test: 'team-rules',
                evidence: `Copy contains team-banned term "${bw}" (from sitecraft-team-rules.md).`,
                fix: `Remove or replace "${bw}".`,
            });
        }
    }
    // Test 3: 15-second test
    const maxWords = surface === 'phone' ? 40 : surface === 'slide' ? 55 : surface === 'document' ? 1200 : 140;
    if (surface !== 'workspace' && surface !== 'document' && wordCount > maxWords) {
        findings.push({
            severity: surface === 'phone' || surface === 'slide' ? 'serious' : 'minor',
            test: '15-second-test',
            evidence: `Static copy is ${wordCount} words (budget for ${surface}: <= ${maxWords} words).`,
            fix: 'Trim explanatory prose or convert repeated items into scannable rows.',
        });
    }
    if (actions.length > 3 && surface !== 'workspace') {
        findings.push({
            severity: 'serious',
            test: '15-second-test',
            evidence: `${actions.length} competing actions shown at once (${actions.join(', ')}).`,
            fix: 'Keep 1 primary action and at most 1–2 clearly subordinate actions.',
        });
    }
    // Test 4: Focus test & Phone/Slide tests
    const isFormScreen = /form|contact|signup|sign up|login|checkout|onboarding|settings/i.test(params.screen);
    if (!isFormScreen && fields.length > 3) {
        findings.push({
            severity: 'serious',
            test: 'focus-test',
            evidence: `${fields.length} form fields visible on a non-form screen ("${params.screen}").`,
            fix: 'Move setup/filter controls into a drawer or progressive disclosure panel.',
        });
    }
    if (surface === 'workspace' && proseBody.join(' ').split(/\s+/).filter(Boolean).length > 45) {
        findings.push({
            severity: 'serious',
            test: 'focus-test',
            evidence: `Workspace screen contains ${proseBody.join(' ').split(/\s+/).filter(Boolean).length} words of explanatory prose above its main content.`,
            fix: 'Strip tutorial paragraphs from daily-use workspaces; let controls and records lead.',
        });
    }
    if (surface === 'phone') {
        if (params.subtitle && params.subtitle.split(/\s+/).length > 8) {
            findings.push({
                severity: 'serious',
                test: 'phone-test',
                evidence: `Long sentence subtitle under phone screen title ("${params.subtitle}").`,
                fix: 'Remove explanatory subtitle on mobile; let the list/controls speak directly.',
            });
        }
        for (const row of params.rows || []) {
            if (row.detail && row.detail.trim().split(/\s+/).filter(Boolean).length > 6) {
                findings.push({
                    severity: 'serious',
                    test: 'phone-test',
                    evidence: `Phone row "${row.title}" detail line exceeds 6 words ("${row.detail.slice(0, 60)}").`,
                    fix: 'Trim row secondary line to <= 6 scannable words.',
                });
            }
        }
    }
    const critical = findings.filter((f) => f.severity === 'critical').length;
    const serious = findings.filter((f) => f.severity === 'serious').length;
    const explainSeconds = Math.max(4, Math.round(wordCount / 3.5 + actions.length * 1.5 + acronyms.length * 2));
    let previousDelta;
    if (params.previousFindings) {
        previousDelta = {
            previousCount: params.previousFindings.length,
            currentCount: findings.length,
            resolved: Math.max(0, params.previousFindings.length - findings.length),
        };
    }
    const isMarketing = /landing|hero|home|sales|pricing|marketing|ad\b/i.test(params.screen);
    const copySuggestions = isMarketing && headline
        ? [
            'Outcome + Proof pattern: "[Concrete result] in [timeframe] — built for [specific audience]."',
            'Before/After Contrast pattern: "Replace [painful status quo] with [one clear mechanism]."',
        ]
        : undefined;
    return {
        screen: params.screen,
        surface,
        pass: surface === 'slide' ? false : critical === 0 && serious === 0,
        ...(surface === 'slide'
            ? { requiresScreenshotReview: true, slideNote: 'Slides never pass on text alone — visually approve the rendered PNG before shipping.' }
            : {}),
        estimatedExplainSeconds: explainSeconds,
        measured: {
            wordCount,
            actionsCount: actions.length,
            fieldsCount: fields.length,
            rowsCount: params.rows?.length ?? 0,
            teamBannedWordsChecked: teamRules.banned.length,
            teamApprovedWordsLoaded: teamRules.approved.length,
        },
        ...(previousDelta ? { previousDelta } : {}),
        ...(copySuggestions ? { copySuggestions } : {}),
        findings,
    };
}
// ==================== 3. DETERMINISTIC DASHBOARD SOURCE REVIEW ====================
export function reviewDashboardStructure(params) {
    const src = params.source;
    const findings = [];
    if (/lorem ipsum|todo:|tbd\b|foo bar|placeholder text|coming soon/i.test(src)) {
        findings.push({
            severity: 'critical',
            test: 'realistic-data',
            evidence: 'Placeholder text ("Lorem ipsum" / "TBD" / "TODO" / "Coming soon") found in dashboard source.',
            fix: 'Replace with realistic domain-specific records, metrics, and dates.',
        });
    }
    if (!/<(nav|aside|header)\b/i.test(src)) {
        findings.push({
            severity: 'serious',
            test: 'app-shell',
            evidence: 'No <nav>, <aside>, or <header> shell landmark detected in screen source.',
            fix: 'Sit the dashboard inside its app shell with clear navigation and page header.',
        });
    }
    if (/text-(?:6xl|7xl|8xl|9xl)\b|font-size:\s*(?:5[6-9]|[6-9]\d)px/i.test(src)) {
        findings.push({
            severity: 'serious',
            test: 'app-scale-title',
            evidence: 'Oversized marketing hero display typography (text-6xl+ / >=56px) detected inside a product dashboard.',
            fix: 'Use app-scale page titles (20–28px / text-xl–text-2xl) so workspace data stays above the fold.',
        });
    }
    if (/(\$|\d+%|\d+,\d{3})/.test(src) && !/tabular-nums|font-mono/i.test(src)) {
        findings.push({
            severity: 'minor',
            test: 'numeric-alignment',
            evidence: 'Numeric KPIs/currencies detected without `tabular-nums` utility.',
            fix: 'Add `tabular-nums` on KPI counters and table numeric cells.',
        });
    }
    if (/<table\b/i.test(src)) {
        if (!/<thead\b/i.test(src) || !/<th\b/i.test(src)) {
            findings.push({
                severity: 'serious',
                test: 'table-semantics',
                evidence: '<table> is missing semantic <thead> / <th> column headers.',
                fix: 'Wrap column headers in <thead><tr><th scope="col">...</th></tr></thead>.',
            });
        }
        if (!/overflow-x-auto|overflow-auto/i.test(src)) {
            findings.push({
                severity: 'minor',
                test: 'table-responsive',
                evidence: '<table> is missing an `overflow-x-auto` horizontal scroll wrapper for narrow viewports.',
                fix: 'Wrap <table> inside <div className="w-full overflow-x-auto">.',
            });
        }
    }
    if (!/loading|skeleton|isLoading/i.test(src) || !/empty|no results|length === 0/i.test(src)) {
        findings.push({
            severity: 'minor',
            test: 'async-states',
            evidence: 'Missing explicit Loading or Empty state handling in dashboard component.',
            fix: 'Add geometry-matched loading skeleton and an actionable empty state.',
        });
    }
    if (!/error|isError|retry/i.test(src)) {
        findings.push({
            severity: 'minor',
            test: 'error-recovery',
            evidence: 'No error/retry recovery branch detected in dashboard source.',
            fix: 'Add a plain-language error state with a Retry button.',
        });
    }
    const iconOnlyButtons = Array.from(src.matchAll(/<button[^>]*>\s*<(?:svg|[A-Z][A-Za-z]*Icon)[^>]*\/?>\s*<\/button>/gi)).filter((m) => !/aria-label|title=/i.test(m[0]));
    if (iconOnlyButtons.length > 0) {
        findings.push({
            severity: 'critical',
            test: 'wcag-icon-button',
            evidence: `${iconOnlyButtons.length} icon-only <button> without aria-label.`,
            fix: 'Add descriptive aria-label="..." to every icon-only button.',
        });
    }
    const critical = findings.filter((f) => f.severity === 'critical').length;
    const serious = findings.filter((f) => f.severity === 'serious').length;
    return {
        screen: params.screen,
        pass: critical === 0 && serious === 0,
        findings,
    };
}
// ==================== 4. SVG ICON & ILLUSTRATION REVIEW (SINGLE OR BATCH + BBOX OPTICAL CHECK) ====================
export async function reviewSvg(params) {
    const items = params.icons?.length
        ? params.icons.slice(0, 24)
        : params.svg
            ? [{ name: params.intent || 'icon', svg: params.svg }]
            : [];
    if (items.length === 0) {
        throw new Error('reviewSvg requires either `svg` or a non-empty `icons` array.');
    }
    const findings = [];
    const allStrokeWidths = new Set();
    const itemMeta = [];
    for (const item of items) {
        const svg = item.svg.trim();
        if (/<script\b|\bon[a-z]+\s*=/i.test(svg)) {
            throw new Error(`Refused SVG "${item.name}": contains <script> or inline event handler.`);
        }
        const vbMatch = svg.match(/viewBox=["']([^"']+)["']/i);
        if (!vbMatch) {
            findings.push({
                severity: 'critical',
                test: 'svg-viewbox',
                selector: item.name,
                evidence: `"${item.name}" is missing an explicit viewBox attribute — will clip or fail to scale.`,
                fix: 'Add viewBox="0 0 24 24" matching the coordinate space.',
            });
        }
        const strokes = Array.from(new Set(Array.from(svg.matchAll(/stroke-width=["']([^"']+)["']/gi)).map((m) => m[1])));
        for (const sw of strokes)
            allStrokeWidths.add(sw);
        if (strokes.length > 2) {
            findings.push({
                severity: 'minor',
                test: 'stroke-consistency',
                selector: item.name,
                evidence: `"${item.name}" mixes ${strokes.length} stroke widths (${strokes.join(', ')}).`,
                fix: 'Unify to 1–2 optical stroke weights (e.g. 1.5 or 2).',
            });
        }
        const pathCount = (svg.match(/<(path|circle|rect|polygon|line|polyline|ellipse)\b/gi) || []).length;
        if (pathCount === 0) {
            findings.push({
                severity: 'critical',
                test: 'empty-svg',
                selector: item.name,
                evidence: `"${item.name}" contains zero vector geometry primitives.`,
            });
        }
        if (!/aria-hidden|role=["']img["']|<title>/i.test(svg)) {
            findings.push({
                severity: 'minor',
                test: 'svg-a11y',
                selector: item.name,
                evidence: `"${item.name}" lacks aria-hidden="true" (decorative) or role="img" + <title> (meaningful).`,
            });
        }
        itemMeta.push({ name: item.name, pathCount, viewBox: vbMatch?.[1] || null, strokeWidths: strokes });
    }
    if (items.length > 1 && allStrokeWidths.size > 2) {
        findings.push({
            severity: 'serious',
            test: 'set-stroke-consistency',
            evidence: `Icon set uses inconsistent stroke widths across icons (${Array.from(allStrokeWidths).join(', ')}).`,
            fix: 'Standardize stroke-width across all icons in the set (e.g., 1.75 or 2).',
        });
    }
    const sizes = params.sizes || [16, 24, 48];
    const outPath = `/tmp/sitecraft-svg-review-${Date.now()}.png`;
    const renderRow = (bg, fg) => `<div style="padding:20px;background:${bg};color:${fg};display:flex;flex-direction:column;gap:16px;">
      ${items
        .map((it, idx) => `<div style="display:flex;align-items:end;gap:24px;">
            <div style="width:90px;font-size:12px;opacity:.75;font-family:monospace">${it.name.replace(/</g, '&lt;')}</div>
            ${sizes
        .map((sz) => `<div style="text-align:center"><div data-svg-idx="${idx}" data-sz="${sz}" style="width:${sz}px;height:${sz}px;margin:0 auto">${it.svg
        .trim()
        .replace(/<svg\b/i, `<svg width="${sz}" height="${sz}"`)}</div><div style="font-size:10px;margin-top:4px;opacity:.7">${sz}px</div></div>`)
        .join('')}
          </div>`)
        .join('')}
    </div>`;
    const html = `<!doctype html><html><body style="margin:0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;">
    ${renderRow('#F4F4F2', '#111111')}
    ${renderRow('#0E100D', '#F4F4F2')}
  </body></html>`;
    const opticalReports = [];
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: 520, height: Math.max(240, items.length * 140) } });
        await page.setContent(html);
        await page.screenshot({ path: outPath, fullPage: true });
        // Measure actual optical bounding-box fill ratio and centering via SVG getBBox()
        const bboxes = await page.evaluate(() => {
            const out = [];
            const seen = new Set();
            for (const wrap of Array.from(document.querySelectorAll('[data-svg-idx]'))) {
                const idx = parseInt(wrap.getAttribute('data-svg-idx') || '-1', 10);
                if (seen.has(idx))
                    continue;
                seen.add(idx);
                const svg = wrap.querySelector('svg');
                if (!svg)
                    continue;
                try {
                    const vb = svg.viewBox?.baseVal;
                    const bb = svg.getBBox();
                    if (vb && vb.width > 0 && vb.height > 0 && bb.width > 0 && bb.height > 0) {
                        const fillRatio = Math.max(bb.width / vb.width, bb.height / vb.height);
                        const cx = bb.x + bb.width / 2;
                        const cy = bb.y + bb.height / 2;
                        const vcx = vb.x + vb.width / 2;
                        const vcy = vb.y + vb.height / 2;
                        const offset = Math.hypot(cx - vcx, cy - vcy) / Math.max(vb.width, vb.height);
                        out.push({ idx, fillRatio, offsetPct: Math.round(offset * 100) });
                    }
                }
                catch { }
            }
            return out;
        });
        for (const b of bboxes) {
            const name = items[b.idx]?.name || `icon-${b.idx}`;
            const fillPct = Math.round(b.fillRatio * 100);
            opticalReports.push({ name, fillRatioPct: fillPct, centeredOffsetPct: b.offsetPct });
            if (fillPct < 35) {
                findings.push({
                    severity: 'serious',
                    test: 'optical-fill',
                    selector: name,
                    evidence: `"${name}" fills only ${fillPct}% of its viewBox — will appear tiny at 16px.`,
                    fix: 'Scale geometry to fill 75–85% of the viewBox (e.g., 2..22 inside a 24x24 grid).',
                });
            }
            else if (fillPct > 99) {
                findings.push({
                    severity: 'minor',
                    test: 'optical-padding',
                    selector: name,
                    evidence: `"${name}" touches/exceeds 100% of viewBox edges (${fillPct}%) — strokes may clip.`,
                    fix: 'Leave 1–2px clear inset around strokes inside the viewBox.',
                });
            }
            if (b.offsetPct > 15) {
                findings.push({
                    severity: 'minor',
                    test: 'optical-centering',
                    selector: name,
                    evidence: `"${name}" bounding-box center is offset by ${b.offsetPct}% from viewBox center.`,
                    fix: 'Re-center vector paths optically inside the viewBox.',
                });
            }
        }
    }
    finally {
        await browser.close();
    }
    return {
        intent: params.intent || (items.length > 1 ? `icon-set (${items.length})` : items[0].name),
        count: items.length,
        items: itemMeta,
        opticalReports,
        strokeWidths: Array.from(allStrokeWidths),
        renderSheetPng: outPath,
        pass: findings.every((f) => f.severity === 'minor'),
        findings,
    };
}
// ==================== 5. FIVE-WAY FIRST-VISIT PLAYWRIGHT WALK ====================
export async function checkFirstVisit(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    const walks = [];
    try {
        // 1. Desktop scanner
        {
            const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
            const errors = [];
            page.on('console', (m) => { if (m.type() === 'error')
                errors.push(m.text()); });
            const t0 = Date.now();
            await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
            const loadMs = Date.now() - t0;
            await waitForPreloader(page, 3600);
            const info = await page.evaluate(() => {
                const h1 = document.querySelector('h1');
                const h1Rect = h1?.getBoundingClientRect();
                const cta = Array.from(document.querySelectorAll('a, button')).find((el) => {
                    const r = el.getBoundingClientRect();
                    return r.width > 60 && r.height > 28 && r.top >= 0 && r.bottom <= window.innerHeight;
                });
                return {
                    h1VisibleAboveFold: Boolean(h1Rect && h1Rect.top >= 0 && h1Rect.bottom <= window.innerHeight),
                    h1Text: h1?.textContent?.trim().slice(0, 80) || null,
                    ctaAboveFold: cta?.textContent?.trim().slice(0, 40) || null,
                };
            });
            const blockers = [];
            if (!info.h1VisibleAboveFold)
                blockers.push('H1 is missing or pushed below the fold at 1440x900.');
            if (!info.ctaAboveFold)
                blockers.push('No clear clickable CTA button/link visible above the fold.');
            if (errors.length > 0)
                blockers.push(`${errors.length} console error(s) on first load.`);
            walks.push({ persona: 'desktop-scanner (1440x900)', passed: blockers.length === 0, metrics: { loadMs, ...info }, blockers });
            await page.close();
        }
        // 2. Mobile thumb-zone visitor
        {
            const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
            await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
            await waitForPreloader(page, 3600);
            const m = await page.evaluate(() => ({
                overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
                bodyFontPx: parseFloat(getComputedStyle(document.body).fontSize) || 16,
            }));
            const blockers = [];
            if (m.overflowX)
                blockers.push('Horizontal overflow on 390x844 mobile viewport.');
            if (m.bodyFontPx < 14)
                blockers.push(`Base body font (${m.bodyFontPx}px) is tiny on mobile.`);
            walks.push({ persona: 'mobile-thumb (390x844)', passed: blockers.length === 0, metrics: m, blockers });
            await page.close();
        }
        // 3. Keyboard-only Tab visitor (verifies Tab reachability + visible focus ring)
        {
            const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
            await page.goto(params.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
            await waitForPreloader(page, 3600);
            const focusedSequence = [];
            for (let i = 0; i < 6; i++) {
                await page.keyboard.press('Tab');
                const info = await page.evaluate(() => {
                    const el = document.activeElement;
                    if (!el)
                        return { tag: 'none', hasVisibleFocus: false };
                    const cs = getComputedStyle(el);
                    const hasOutline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth || '0') > 0;
                    const hasShadow = cs.boxShadow !== 'none';
                    return { tag: el.tagName.toLowerCase(), hasVisibleFocus: hasOutline || hasShadow };
                });
                focusedSequence.push(info);
            }
            const interactiveHits = focusedSequence.filter((f) => ['a', 'button', 'input', 'textarea', 'select'].includes(f.tag));
            const visibleFocusCount = interactiveHits.filter((f) => f.hasVisibleFocus).length;
            const blockers = [];
            if (interactiveHits.length === 0)
                blockers.push('Pressing Tab 6 times never focused an interactive control.');
            else if (visibleFocusCount === 0)
                blockers.push('Tabbed interactive controls show no visible :focus-visible outline or ring.');
            walks.push({
                persona: 'keyboard-only',
                passed: blockers.length === 0,
                metrics: { focusedSequence, interactiveHits: interactiveHits.length, visibleFocusCount },
                blockers,
            });
            await page.close();
        }
        // 4. Reduced-motion visitor
        {
            const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.goto(params.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
            await waitForPreloader(page, 3600);
            const visibleWords = await page.evaluate(() => (document.body.innerText || '').trim().split(/\s+/).filter(Boolean).length);
            const blockers = visibleWords < 20 ? ['Page rendered almost blank under prefers-reduced-motion: reduce.'] : [];
            walks.push({ persona: 'reduced-motion', passed: blockers.length === 0, metrics: { visibleWords }, blockers });
            await page.close();
        }
        // 5. Dark-scheme visitor (resolves real CSS Color 4 body fg/bg contrast under dark scheme)
        {
            const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
            await page.emulateMedia({ colorScheme: 'dark' });
            await page.goto(params.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
            await waitForPreloader(page, 3600);
            const colors = await page.evaluate(() => {
                const c = document.createElement('canvas');
                c.width = 1;
                c.height = 1;
                const ctx = c.getContext('2d', { willReadFrequently: true });
                const toHex = (raw, fallback) => {
                    if (!ctx || !raw || raw === 'transparent')
                        return fallback;
                    ctx.clearRect(0, 0, 1, 1);
                    ctx.fillStyle = fallback;
                    ctx.fillRect(0, 0, 1, 1);
                    ctx.fillStyle = raw;
                    ctx.fillRect(0, 0, 1, 1);
                    const d = ctx.getImageData(0, 0, 1, 1).data;
                    return `#${d[0].toString(16).padStart(2, '0')}${d[1].toString(16).padStart(2, '0')}${d[2].toString(16).padStart(2, '0')}`.toUpperCase();
                };
                const bcs = getComputedStyle(document.body);
                const hcs = getComputedStyle(document.documentElement);
                const bgHex = toHex(bcs.backgroundColor, toHex(hcs.backgroundColor, '#FFFFFF'));
                const fgHex = toHex(bcs.color, '#000000');
                return { bodyBg: bgHex, bodyFg: fgHex };
            });
            const darkContrast = wcagContrast(colors.bodyFg, colors.bodyBg);
            const blockers = darkContrast < 4.5
                ? [`Dark-scheme body text (${colors.bodyFg}) on background (${colors.bodyBg}) fails WCAG AA contrast (${darkContrast}:1).`]
                : [];
            walks.push({
                persona: 'prefers-dark-scheme',
                passed: blockers.length === 0,
                metrics: { ...colors, contrastRatio: darkContrast },
                blockers,
            });
            await page.close();
        }
    }
    finally {
        await browser.close();
    }
    const allBlockers = walks.flatMap((w) => w.blockers.map((b) => `[${w.persona}] ${b}`));
    return {
        url: params.url,
        task: params.task || 'First-visit comprehension & usability walk',
        pass: allBlockers.length === 0,
        blockersRanked: allBlockers,
        walks,
    };
}
