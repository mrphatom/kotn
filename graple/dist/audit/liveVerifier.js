import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { GRAPLE_MODE_PATH } from '../paths.js';
const require = createRequire(import.meta.url);
export const CHROMIUM_WEBGL_ARGS = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--enable-webgl2',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
];
async function getActiveMode() {
    try {
        const raw = await fs.readFile(GRAPLE_MODE_PATH, 'utf8');
        return JSON.parse(raw).mode || 'original';
    }
    catch {
        return 'original';
    }
}
function loadPlaywright() {
    try {
        return require('playwright');
    }
    catch {
        return require('/home/boxd/sitecraft/node_modules/playwright');
    }
}
export async function verifyPageLive(params) {
    const mode = await getActiveMode();
    if (!params.ignoreMode && (mode === 'clone' || mode === 'mirror')) {
        return {
            url: params.url,
            passed: true,
            bypassed: true,
            mode,
            hardBlockCount: 0,
            warnCount: 0,
            findings: [],
            desktop: {
                viewport: '1440x900',
                overflowX: false,
                scrollWidth: 1440,
                scrollHeight: 0,
                sections: 0,
                canvasCount: 0,
                webglReady: true,
                brokenImages: [],
                fontsLoaded: [],
                distinctFontFamiliesCount: 0,
                hasOgImage: true,
                hasMetaDescription: true,
                h1FontSizePx: null,
                h1FontFamily: null,
                h1IsGradientClipped: false,
                h1HasMixedItalicOrSerifChild: false,
                stickyBrokenAncestors: [],
                thinSmallTextCount: 0,
                blurBlobCount: 0,
                nestedCardCount: 0,
                wrappedButtonCount: 0,
                lowContrastCount: 0,
                preloaderBlocking: false,
                heroCtaMisaligned: false,
                flatTypeHierarchy: false,
                skippedHeadingCount: 0,
                longLineParagraphCount: 0,
                crampedPaddingCount: 0,
            },
            mobile: {
                viewport: '390x844',
                overflowX: false,
                scrollWidth: 390,
                h1AboveFold: true,
                primaryCtaAboveFold: true,
                smallTouchTargetCount: 0,
            },
            scrollMotion: {
                actualMaxScrollY: 0,
                elementsMutatedOnScroll: 0,
                nonCompositedScrollShifts: 0,
                sampleSelectors: [],
            },
            reducedMotionOk: true,
            failedRequests: [],
            errors: [],
        };
    }
    const waitMs = Math.max(200, Math.min(8000, params.waitMs ?? 1000));
    const { chromium } = loadPlaywright();
    const browser = await chromium.launch({ headless: true, args: CHROMIUM_WEBGL_ARGS });
    const errors = [];
    const failedRequests = [];
    const findings = [];
    try {
        // 1. Desktop (1440x900) with WebGL2/SwiftShader enabled
        const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await dCtx.newPage();
        page.on('console', (m) => {
            if (m.type() === 'error')
                errors.push(`console: ${m.text()}`);
        });
        page.on('pageerror', (e) => {
            errors.push(`pageerror: ${e.message}`);
        });
        page.on('requestfailed', (req) => {
            const u = req.url();
            if (!/favicon\.ico/i.test(u)) {
                failedRequests.push(`${req.failure()?.errorText || 'failed'} ${u}`);
            }
        });
        page.on('response', (res) => {
            const u = res.url();
            if (res.status() >= 400 && !/favicon\.ico/i.test(u)) {
                failedRequests.push(`HTTP ${res.status()} ${u}`);
            }
        });
        await page.goto(params.url, { waitUntil: 'load', timeout: 30_000 });
        await page.waitForTimeout(waitMs);
        const desktop = await page.evaluate(`(async () => {
      await document.fonts.ready;
      const parseRgba = (raw) => {
        const m = raw.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:[,\\s/]+([\\d.]+))?\\s*\\)/i);
        if (!m) return null;
        return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), m[4] !== undefined ? parseFloat(m[4]) : 1];
      };
      const lum = ([r, g, b]) => {
        const ch = (v) => {
          const n = v / 255;
          return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
      };
      const effectiveBg = (el) => {
        let cur = el;
        while (cur) {
          const bg = parseRgba(getComputedStyle(cur).backgroundColor);
          if (bg && bg[3] >= 0.85) return bg;
          cur = cur.parentElement;
        }
        return [255, 255, 255, 1];
      };
      const ratio = (a, b) => {
        const l1 = lum(a);
        const l2 = lum(b);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };

      const fontsLoaded = Array.from(
        new Set(
          Array.from(document.fonts)
            .filter((f) => f.status === 'loaded')
            .map((f) => f.family.replace(/['"]/g, '').trim())
        )
      );

      const usedFamilies = new Set();
      for (const el of Array.from(document.querySelectorAll('h1, h2, h3, p, a, button, li, span')).slice(0, 200)) {
        const fam = getComputedStyle(el).fontFamily.split(',')[0]?.replace(/['"]/g, '').trim();
        if (fam && !/^(system-ui|sans-serif|serif|monospace|-apple-system|ui-sans-serif|arial|helvetica)$/i.test(fam)) {
          usedFamilies.add(fam);
        }
      }

      const imgs = Array.from(document.querySelectorAll('img'));
      const brokenImages = imgs
        .filter((i) => !i.complete || i.naturalWidth === 0)
        .map((i) => i.getAttribute('src') || 'unnamed-img')
        .slice(0, 10);

      const canvases = Array.from(document.querySelectorAll('canvas'));
      const webglReady = (() => {
        try {
          const c = document.createElement('canvas');
          return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
        } catch {
          return false;
        }
      })();

      const h1 = document.querySelector('h1');
      const h1cs = h1 ? getComputedStyle(h1) : null;
      const h1BgClip = h1cs ? h1cs.webkitBackgroundClip || h1cs.backgroundClip || '' : '';
      const h1Color = h1cs ? h1cs.color || '' : '';
      const h1IsGradientClipped =
        /text/i.test(String(h1BgClip)) && /rgba\\(\\s*0,\\s*0,\\s*0,\\s*0\\s*\\)|transparent/i.test(h1Color);
      const h1BaseFamily = h1cs ? h1cs.fontFamily.split(',')[0]?.replace(/['"]/g, '').trim().toLowerCase() || '' : '';
      const h1HasMixedItalicOrSerifChild = Boolean(
        h1 &&
          Array.from(h1.querySelectorAll('em, i, span')).some((child) => {
            const ccs = getComputedStyle(child);
            const cFam = ccs.fontFamily.split(',')[0]?.replace(/['"]/g, '').trim().toLowerCase() || '';
            const styleDiff = ccs.fontStyle === 'italic' && h1cs?.fontStyle !== 'italic';
            const famDiff = Boolean(cFam && h1BaseFamily && cFam !== h1BaseFamily);
            return styleDiff || famDiff;
          })
      );

      const stickyBrokenAncestors = [];
      for (const el of Array.from(document.querySelectorAll('*')).slice(0, 400)) {
        const cs = getComputedStyle(el);
        if (cs.position !== 'sticky') continue;
        let p = el.parentElement;
        while (p && p !== document.documentElement) {
          const pcs = getComputedStyle(p);
          if (pcs.overflow === 'hidden' || pcs.overflowY === 'hidden' || pcs.overflowX === 'hidden') {
            stickyBrokenAncestors.push(
              el.tagName.toLowerCase() + ' inside ' + p.tagName.toLowerCase() + (p.className && typeof p.className === 'string' ? '.' + p.className.trim().split(/\\s+/)[0] : '')
            );
            break;
          }
          p = p.parentElement;
        }
      }

      const isBorderedRoundedCard = (el) => {
        const cs = getComputedStyle(el);
        const rad = parseFloat(cs.borderTopLeftRadius) || 0;
        const bw = parseFloat(cs.borderTopWidth) || 0;
        const bc = parseRgba(cs.borderTopColor);
        const r = el.getBoundingClientRect();
        return rad >= 10 && bw >= 1 && (!bc || bc[3] > 0.08) && r.width >= 100 && r.height >= 48;
      };

      let nestedCardCount = 0;
      let thinSmallTextCount = 0;
      let blurBlobCount = 0;
      for (const el of Array.from(document.querySelectorAll('*')).slice(0, 500)) {
        const cs = getComputedStyle(el);
        const fs = parseFloat(cs.fontSize);
        const fw = parseInt(cs.fontWeight, 10);
        if (el.children.length === 0 && (el.textContent || '').trim().length > 0 && fs > 0 && fs < 14 && fw > 0 && fw < 400) {
          thinSmallTextCount++;
        }
        const f = cs.filter || '';
        const blurMatch = f.match(/blur\\(\\s*(\\d+(?:\\.\\d+)?)px\\s*\\)/i);
        if (blurMatch && parseFloat(blurMatch[1]) >= 24) {
          const r = el.getBoundingClientRect();
          if (r.width >= 160 && r.height >= 160) blurBlobCount++;
        }
        if ((el.tagName === 'DIV' || el.tagName === 'ARTICLE' || el.tagName === 'SECTION') && isBorderedRoundedCard(el)) {
          let p = el.parentElement;
          while (p && p !== document.body) {
            if (isBorderedRoundedCard(p)) {
              nestedCardCount++;
              break;
            }
            p = p.parentElement;
          }
        }
      }

      let wrappedButtonCount = 0;
      for (const btn of Array.from(document.querySelectorAll('button, a[role="button"]')).slice(0, 40)) {
        const text = (btn.textContent || '').trim();
        if (!text || text.length > 48) continue;
        const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          if ((node.textContent || '').trim().length > 0) {
            const range = document.createRange();
            range.selectNodeContents(node);
            if (range.getClientRects().length > 1) {
              wrappedButtonCount++;
              break;
            }
          }
          node = walker.nextNode();
        }
      }

      let lowContrastCount = 0;
      for (const el of Array.from(document.querySelectorAll('h1, h2, h3, p, a, button')).slice(0, 80)) {
        if ((el.textContent || '').trim().length === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const cs = getComputedStyle(el);
        const fg = parseRgba(cs.color);
        if (!fg || fg[3] < 0.5) continue;
        const bg = effectiveBg(el);
        const fs = parseFloat(cs.fontSize) || 16;
        const threshold = fs >= 24 ? 3.0 : 4.5;
        if (ratio(fg, bg) < threshold) lowContrastCount++;
      }

      const preloaderBlocking = Array.from(document.querySelectorAll('div, section')).some((el) => {
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed') return false;
        const z = parseInt(cs.zIndex, 10);
        if (Number.isNaN(z) || z < 999) return false;
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.15) return false;
        const r = el.getBoundingClientRect();
        return r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9;
      });

      let heroCtaMisaligned = false;
      const firstSection = document.querySelector('main section, section') || document.body;
      for (const row of Array.from(firstSection.querySelectorAll('div')).slice(0, 30)) {
        const kids = Array.from(row.children).filter((c) => c.tagName === 'A' || c.tagName === 'BUTTON');
        if (kids.length < 2) continue;
        const r0 = kids[0].getBoundingClientRect();
        const r1 = kids[1].getBoundingClientRect();
        if (Math.abs(r0.left - r1.left) < 10) continue;
        const c0 = r0.top + r0.height / 2;
        const c1 = r1.top + r1.height / 2;
        if (Math.abs(c0 - c1) > 8) {
          heroCtaMisaligned = true;
          break;
        }
      }

      const h1Size = h1cs ? parseFloat(h1cs.fontSize) : 0;
      const bodySize = parseFloat(getComputedStyle(document.body).fontSize) || 16;
      const flatTypeHierarchy = Boolean(h1 && h1Size > 0 && bodySize > 0 && h1Size / bodySize < 1.2);

      let skippedHeadingCount = 0;
      let prevLevel = 0;
      for (const h of Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))) {
        const lvl = parseInt(h.tagName.slice(1), 10);
        if (prevLevel > 0 && lvl - prevLevel > 1) skippedHeadingCount++;
        prevLevel = lvl;
      }

      let longLineParagraphCount = 0;
      for (const p of Array.from(document.querySelectorAll('p')).slice(0, 60)) {
        const txt = (p.textContent || '').trim();
        if (txt.length < 120) continue;
        const r = p.getBoundingClientRect();
        const fs = parseFloat(getComputedStyle(p).fontSize) || 16;
        if (r.width > fs * 52) longLineParagraphCount++;
      }

      let crampedPaddingCount = 0;
      for (const el of Array.from(document.querySelectorAll('button, a[role="button"]')).slice(0, 40)) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const cs = getComputedStyle(el);
        const bg = parseRgba(cs.backgroundColor);
        const bw = parseFloat(cs.borderTopWidth) || 0;
        if ((bg && bg[3] > 0.1) || bw >= 1) {
          const pt = parseFloat(cs.paddingTop) || 0;
          const pl = parseFloat(cs.paddingLeft) || 0;
          if (pt < 6 || pl < 8) crampedPaddingCount++;
        }
      }

      return {
        viewport: '1440x900',
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.body.scrollHeight,
        sections: document.querySelectorAll('section').length,
        canvasCount: canvases.length,
        webglReady,
        brokenImages,
        fontsLoaded,
        distinctFontFamiliesCount: usedFamilies.size,
        hasOgImage: Boolean(document.querySelector('meta[property="og:image"]')),
        hasMetaDescription: Boolean(document.querySelector('meta[name="description"]')),
        h1FontSizePx: h1cs ? Math.round(parseFloat(h1cs.fontSize) * 10) / 10 : null,
        h1FontFamily: h1cs ? h1cs.fontFamily.split(',')[0]?.replace(/['"]/g, '').trim() || null : null,
        h1IsGradientClipped,
        h1HasMixedItalicOrSerifChild,
        stickyBrokenAncestors: Array.from(new Set(stickyBrokenAncestors)).slice(0, 8),
        thinSmallTextCount,
        blurBlobCount,
        nestedCardCount,
        wrappedButtonCount,
        lowContrastCount,
        preloaderBlocking,
        heroCtaMisaligned,
        flatTypeHierarchy,
        skippedHeadingCount,
        longLineParagraphCount,
        crampedPaddingCount,
      };
    })()`);
        // Live scroll motion check (0% -> 35% -> 75%)
        const snap = async () => page.evaluate(() => {
            const list = Array.from(document.querySelectorAll('section, img, h1, h2, canvas, [data-parallax], [data-scroll]')).slice(0, 120);
            return {
                scrollY: Math.round(window.scrollY || 0),
                items: list.map((el, i) => {
                    const cs = getComputedStyle(el);
                    const r = el.getBoundingClientRect();
                    return {
                        key: `${i}:${el.tagName.toLowerCase()}`,
                        t: cs.transform,
                        o: cs.opacity,
                        c: cs.clipPath,
                        w: Math.round(r.width),
                        h: Math.round(r.height),
                    };
                }),
            };
        });
        const before = await snap();
        const maxScroll = Math.max(0, desktop.scrollHeight - 900);
        const mutated = new Set();
        let nonCompositedScrollShifts = 0;
        let actualMaxScrollY = before.scrollY;
        for (const pct of [0.35, 0.75]) {
            await page.evaluate((y) => {
                window.scrollTo({ top: y, behavior: 'instant' });
                window.dispatchEvent(new Event('scroll'));
            }, Math.round(maxScroll * pct));
            await page.waitForTimeout(280);
            const after = await snap();
            if (after.scrollY > actualMaxScrollY)
                actualMaxScrollY = after.scrollY;
            for (let i = 0; i < Math.min(before.items.length, after.items.length); i++) {
                const a = before.items[i];
                const b = after.items[i];
                if (a.t !== b.t || a.o !== b.o || a.c !== b.c)
                    mutated.add(b.key);
                if (a.t === b.t && (Math.abs(a.w - b.w) > 4 || Math.abs(a.h - b.h) > 4)) {
                    nonCompositedScrollShifts++;
                }
            }
        }
        const scrollMotion = {
            actualMaxScrollY,
            elementsMutatedOnScroll: mutated.size,
            nonCompositedScrollShifts,
            sampleSelectors: Array.from(mutated).slice(0, 10),
        };
        await dCtx.close();
        // 2. Mobile (390x844)
        const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const mPage = await mCtx.newPage();
        await mPage.goto(params.url, { waitUntil: 'load', timeout: 30_000 });
        await mPage.waitForTimeout(Math.min(waitMs, 1000));
        const mobile = await mPage.evaluate(() => {
            const h1 = document.querySelector('h1');
            const h1Rect = h1 ? h1.getBoundingClientRect() : null;
            const ctas = Array.from(document.querySelectorAll('main a, main button, section a, section button'));
            const ctaAbove = ctas.some((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 40 && r.height >= 32 && r.top >= 0 && r.bottom <= 844;
            });
            let smallTouchTargetCount = 0;
            for (const el of Array.from(document.querySelectorAll('button, a[role="button"], input, select')).slice(0, 40)) {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0)
                    continue;
                if (r.height < 40 || r.width < 40)
                    smallTouchTargetCount++;
            }
            return {
                viewport: '390x844',
                overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
                scrollWidth: document.documentElement.scrollWidth,
                h1AboveFold: h1Rect ? h1Rect.top < 844 && h1Rect.bottom > 0 : false,
                primaryCtaAboveFold: ctaAbove,
                smallTouchTargetCount,
            };
        });
        await mCtx.close();
        // 3. Reduced-motion smoke check
        let reducedMotionOk = true;
        const rCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
        const rPage = await rCtx.newPage();
        rPage.on('pageerror', () => {
            reducedMotionOk = false;
        });
        await rPage.goto(params.url, { waitUntil: 'load', timeout: 20_000 }).catch(() => {
            reducedMotionOk = false;
        });
        await rCtx.close();
        // Build structured findings
        if (errors.length > 0) {
            findings.push({
                ruleId: 'live-console-errors',
                severity: 'hard-block',
                excerpt: errors[0].slice(0, 120),
                message: `${errors.length} console/page error(s) fired during live render.`,
                fix: 'Fix runtime exceptions and failed resource loads before shipping.',
                source: 'graple-live',
            });
        }
        if (failedRequests.length > 0) {
            findings.push({
                ruleId: 'live-failed-requests',
                severity: 'hard-block',
                excerpt: failedRequests.slice(0, 2).join('; ').slice(0, 120),
                message: `${failedRequests.length} network request(s) failed or returned HTTP >= 400.`,
                fix: 'Fix broken asset URLs, fonts, scripts, or API endpoints.',
                source: 'graple-live',
            });
        }
        if (desktop.overflowX) {
            findings.push({
                ruleId: 'live-desktop-overflow',
                severity: 'hard-block',
                excerpt: `scrollWidth=${desktop.scrollWidth} > 1440`,
                message: 'Horizontal overflow detected on desktop viewport (1440x900).',
                fix: 'Use overflow-x: clip on root wrappers and constrain wide transforms/tables.',
                source: 'graple-live',
            });
        }
        if (mobile.overflowX) {
            findings.push({
                ruleId: 'live-mobile-overflow',
                severity: 'hard-block',
                excerpt: `scrollWidth=${mobile.scrollWidth} > 390`,
                message: 'Horizontal overflow detected on mobile viewport (390x844).',
                fix: 'Wrap overflowing text/media and verify responsive widths.',
                source: 'graple-live',
            });
        }
        if (desktop.brokenImages.length > 0) {
            findings.push({
                ruleId: 'live-broken-images',
                severity: 'hard-block',
                excerpt: desktop.brokenImages.slice(0, 3).join(', '),
                message: `${desktop.brokenImages.length} image(s) failed to load (naturalWidth === 0).`,
                fix: 'Fix broken image URLs/paths or bundle assets locally.',
                source: 'graple-live',
            });
        }
        if (desktop.h1IsGradientClipped && desktop.blurBlobCount > 0) {
            findings.push({
                ruleId: 'live-motif-gradient-h1-blur-blob',
                severity: 'hard-block',
                excerpt: `gradient-clipped H1 + ${desktop.blurBlobCount} large blur blob(s)`,
                message: 'Computed-style AI-slop hero combo detected live.',
                fix: 'Use solid high-contrast display color and replace large blur blobs with real media or WebGL.',
                source: 'graple-live',
            });
        }
        if (!reducedMotionOk) {
            findings.push({
                ruleId: 'live-reduced-motion-error',
                severity: 'hard-block',
                excerpt: 'Page threw an error under prefers-reduced-motion: reduce',
                message: 'Runtime error under reduced-motion preference.',
                fix: 'Guard motion setup cleanly with gsap.matchMedia() / matchMedia checks.',
                source: 'graple-live',
            });
        }
        if (desktop.h1HasMixedItalicOrSerifChild) {
            findings.push({
                ruleId: 'live-h1-mixed-italic-serif',
                severity: 'warn',
                excerpt: '<h1> contains child with mixed font-style/font-family',
                message: 'Mixed sans + italic/serif accent word hack detected inside <h1>.',
                fix: 'Set <h1> in one unified display typeface instead of italicizing/serifing trailing words.',
                source: 'graple-live',
            });
        }
        if (desktop.nestedCardCount > 0) {
            findings.push({
                ruleId: 'live-nested-rounded-cards',
                severity: 'warn',
                excerpt: `${desktop.nestedCardCount} nested bordered rounded card(s)`,
                message: 'Rounded bordered card nested inside another rounded bordered card.',
                fix: 'Flatten card nesting using whitespace, typography, and single-axis dividers.',
                source: 'graple-live',
            });
        }
        if (desktop.preloaderBlocking) {
            findings.push({
                ruleId: 'live-preloader-blocking',
                severity: 'warn',
                excerpt: 'Full-viewport fixed overlay still visible after load wait',
                message: 'Preloader curtain is blocking first paint.',
                fix: 'Cap intro curtains at <= 800ms or reveal on DOMContentLoaded.',
                source: 'graple-live',
            });
        }
        if (desktop.heroCtaMisaligned) {
            findings.push({
                ruleId: 'live-hero-cta-misaligned',
                severity: 'warn',
                excerpt: 'Hero CTA siblings vertically misaligned (>8px center delta)',
                message: 'Secondary hero CTA is not vertically centered with the primary CTA.',
                fix: 'Set align-items: center (items-center) on the hero CTA flex row.',
                source: 'graple-live',
            });
        }
        if (desktop.wrappedButtonCount > 0) {
            findings.push({
                ruleId: 'live-wrapped-button-text',
                severity: 'warn',
                excerpt: `${desktop.wrappedButtonCount} button(s) wrapped onto multiple lines`,
                message: 'Button text wrapped onto multiple lines.',
                fix: 'Keep button labels concise (2-4 words) with white-space: nowrap.',
                source: 'graple-live',
            });
        }
        if (desktop.lowContrastCount > 0) {
            findings.push({
                ruleId: 'live-low-contrast',
                severity: 'warn',
                excerpt: `${desktop.lowContrastCount} visible text node(s) below WCAG AA`,
                message: 'Computed foreground/background contrast fell below WCAG AA.',
                fix: 'Increase contrast to >=4.5:1 for body text and >=3:1 for large display headings.',
                source: 'graple-live',
            });
        }
        if (desktop.stickyBrokenAncestors.length > 0) {
            findings.push({
                ruleId: 'live-sticky-overflow-hidden',
                severity: 'warn',
                excerpt: desktop.stickyBrokenAncestors[0],
                message: `${desktop.stickyBrokenAncestors.length} sticky element(s) sit inside an overflow: hidden ancestor.`,
                fix: 'Change ancestor overflow to overflow-x: clip (or overflow: clip).',
                source: 'graple-live',
            });
        }
        if (desktop.distinctFontFamiliesCount > 3) {
            findings.push({
                ruleId: 'live-too-many-fonts',
                severity: 'warn',
                excerpt: `${desktop.distinctFontFamiliesCount} distinct families: ${desktop.fontsLoaded.slice(0, 5).join(', ')}`,
                message: 'More than 2 font families (+ optional mono) active on page.',
                fix: 'Consolidate typography to at most 2 families plus optional monospace for code/data.',
                source: 'graple-live',
            });
        }
        if (!desktop.hasOgImage || !desktop.hasMetaDescription) {
            findings.push({
                ruleId: 'live-missing-meta-og',
                severity: 'warn',
                excerpt: `og:image=${desktop.hasOgImage}, description=${desktop.hasMetaDescription}`,
                message: 'Missing SEO description and/or og:image preview meta tag.',
                fix: 'Add <meta name="description"> and <meta property="og:image"> in <head>.',
                source: 'graple-live',
            });
        }
        if (desktop.thinSmallTextCount > 0) {
            findings.push({
                ruleId: 'live-thin-small-text',
                severity: 'warn',
                excerpt: `${desktop.thinSmallTextCount} node(s) <14px with weight <400`,
                message: 'Thin font weights used on small text (<14px) degrade legibility.',
                fix: 'Bump font weight to at least 400 (or 500) on text smaller than 14px.',
                source: 'graple-live',
            });
        }
        if (!mobile.primaryCtaAboveFold) {
            findings.push({
                ruleId: 'live-mobile-cta-below-fold',
                severity: 'warn',
                excerpt: 'No primary CTA visible within 390x844 mobile fold',
                message: 'Primary action is pushed below the initial mobile screen (844px).',
                fix: 'Tighten mobile hero spacing so headline and primary CTA fit inside the first 844px.',
                source: 'graple-live',
            });
        }
        if (mobile.smallTouchTargetCount > 0) {
            findings.push({
                ruleId: 'live-small-touch-targets',
                severity: 'warn',
                excerpt: `${mobile.smallTouchTargetCount} interactive control(s) smaller than 40px on mobile`,
                message: 'Small mobile touch targets hurt tap accuracy.',
                fix: 'Give interactive controls at least 40-44px hit height/width.',
                source: 'graple-live',
            });
        }
        if (scrollMotion.nonCompositedScrollShifts > 0) {
            findings.push({
                ruleId: 'live-non-composited-scroll-shift',
                severity: 'warn',
                excerpt: `${scrollMotion.nonCompositedScrollShifts} non-transform dimension shift(s) during scroll`,
                message: 'Element width/height changed during scroll without transform — likely layout thrashing.',
                fix: 'Animate transform/opacity/clip-path instead of width/height/top/left during scroll.',
                source: 'graple-live',
            });
        }
        if (desktop.flatTypeHierarchy) {
            findings.push({
                ruleId: 'live-flat-type-hierarchy',
                severity: 'warn',
                excerpt: `h1=${desktop.h1FontSizePx}px barely larger than body`,
                message: 'Heading hierarchy is flat (< 1.2x body size).',
                fix: 'Increase display H1 scale to at least 2.4x–5.7x body size per empirical Vault norms.',
                source: 'graple-live',
            });
        }
        if (desktop.skippedHeadingCount > 0) {
            findings.push({
                ruleId: 'live-skipped-headings',
                severity: 'warn',
                excerpt: `${desktop.skippedHeadingCount} skipped heading level jump(s)`,
                message: 'Heading hierarchy skips levels (e.g. h1 -> h3).',
                fix: 'Keep semantic heading levels sequential (h1 -> h2 -> h3).',
                source: 'graple-live',
            });
        }
        if (desktop.longLineParagraphCount > 0) {
            findings.push({
                ruleId: 'live-long-lines',
                severity: 'warn',
                excerpt: `${desktop.longLineParagraphCount} paragraph(s) exceeding ~80ch measure`,
                message: 'Body paragraph measure is too wide for comfortable reading.',
                fix: 'Constrain body paragraphs to max-width: 60ch–75ch.',
                source: 'graple-live',
            });
        }
        if (desktop.crampedPaddingCount > 0) {
            findings.push({
                ruleId: 'live-cramped-padding',
                severity: 'warn',
                excerpt: `${desktop.crampedPaddingCount} button/control(s) with cramped padding (<6px/8px)`,
                message: 'Interactive button padding is too tight.',
                fix: 'Use at least 8px–12px vertical and 16px–24px horizontal button padding.',
                source: 'graple-live',
            });
        }
        const hardBlockCount = findings.filter((f) => f.severity === 'hard-block').length;
        const warnCount = findings.filter((f) => f.severity === 'warn').length;
        return {
            url: params.url,
            passed: hardBlockCount === 0,
            hardBlockCount,
            warnCount,
            findings,
            desktop,
            mobile,
            scrollMotion,
            reducedMotionOk,
            failedRequests,
            errors,
        };
    }
    finally {
        await browser.close();
    }
}
