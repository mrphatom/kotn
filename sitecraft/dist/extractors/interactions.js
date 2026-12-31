import fs from 'node:fs/promises';
import path from 'node:path';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import { getBrowserInitScript } from '../hooks/browserHooks.js';
const TRACKED_PROPS = [
    'color',
    'backgroundColor',
    'borderColor',
    'transform',
    'opacity',
    'boxShadow',
    'clipPath',
    'letterSpacing',
];
/**
 * Probes real mouse hover states on top interactive controls (buttons, links, cards)
 * and records exact before -> after computed-style diffs + transitions.
 */
export async function probeHoverStates(page, maxTargets = 12) {
    const candidates = await page.evaluate((limit) => {
        const els = Array.from(document.querySelectorAll('a, button, [role="button"]'));
        const out = [];
        const seen = new Set();
        for (let i = 0; i < els.length && out.length < limit; i++) {
            const el = els[i];
            const rect = el.getBoundingClientRect();
            if (rect.width < 12 || rect.height < 12)
                continue;
            if (rect.top < 0 || rect.bottom > window.innerHeight)
                continue;
            const cs = getComputedStyle(el);
            if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0')
                continue;
            const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
            const id = el.id ? `#${el.id}` : '';
            const cls = typeof el.className === 'string' && el.className.trim()
                ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
                : '';
            const key = `${el.tagName}|${text}|${cls}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            el.setAttribute('data-sc-probe', String(out.length));
            out.push({
                selector: `${el.tagName.toLowerCase()}${id}${cls}`,
                tag: el.tagName.toLowerCase(),
                text,
                x: Math.round(rect.left + rect.width / 2),
                y: Math.round(rect.top + rect.height / 2),
            });
        }
        return out;
    }, maxTargets);
    const diffs = [];
    for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        const readStyles = async () => page.evaluate(({ idx, props }) => {
            const el = document.querySelector(`[data-sc-probe="${idx}"]`);
            if (!el)
                return null;
            const cs = getComputedStyle(el);
            const styles = {};
            for (const p of props)
                styles[p] = cs[p];
            return {
                styles,
                transition: cs.transition,
                cursor: cs.cursor,
            };
        }, { idx: i, props: TRACKED_PROPS });
        await page.mouse.move(2, 2);
        await page.waitForTimeout(80);
        const before = await readStyles();
        if (!before)
            continue;
        await page.mouse.move(c.x, c.y);
        await page.waitForTimeout(260);
        const after = await readStyles();
        if (!after)
            continue;
        const changes = {};
        for (const prop of TRACKED_PROPS) {
            if (before.styles[prop] !== after.styles[prop]) {
                changes[prop] = { before: before.styles[prop], after: after.styles[prop] };
            }
        }
        if (Object.keys(changes).length > 0 || (before.transition && before.transition !== 'all 0s ease 0s')) {
            diffs.push({
                selector: c.selector,
                tag: c.tag,
                text: c.text,
                transition: after.transition,
                cursor: after.cursor,
                changes,
            });
        }
    }
    // Clean up probe attributes & park cursor
    await page.mouse.move(2, 2);
    await page.evaluate(() => {
        document.querySelectorAll('[data-sc-probe]').forEach((el) => el.removeAttribute('data-sc-probe'));
    });
    return diffs;
}
/**
 * Standalone live behavioral verification runner (`sitecraft_interact` tool):
 * Executes real mouse/keyboard/scroll actions on a live URL and saves real PNGs + computed style diffs.
 */
export async function runLiveInteractions(params) {
    const hostSlug = new URL(params.url).hostname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const outDir = params.outDir || path.resolve('/tmp', `sitecraft-interact-${hostSlug}-${Date.now()}`);
    await fs.mkdir(outDir, { recursive: true });
    const { browser } = await launchCraftBrowser({ headless: true });
    const steps = [];
    try {
        const context = await browser.newContext({
            viewport: { width: params.viewportWidth ?? 1440, height: params.viewportHeight ?? 900 },
        });
        const page = await context.newPage();
        await page.addInitScript(getBrowserInitScript());
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 40000 }).catch(() => { });
        await page.waitForTimeout(2000);
        // Install lightweight mutation counter
        await page.evaluate(() => {
            const winAny = window;
            winAny.__scMutCount = 0;
            const obs = new MutationObserver((muts) => {
                winAny.__scMutCount = (winAny.__scMutCount || 0) + muts.length;
            });
            obs.observe(document.body, { subtree: true, childList: true, attributes: true });
        });
        for (let i = 0; i < params.actions.length; i++) {
            const act = params.actions[i];
            await page.evaluate(() => {
                window.__scMutCount = 0;
            }).catch(() => { });
            let beforeStyles = null;
            if (act.selector) {
                beforeStyles = await page
                    .evaluate(({ sel, props }) => {
                    const el = document.querySelector(sel);
                    if (!el)
                        return null;
                    const cs = getComputedStyle(el);
                    const r = {};
                    for (const p of props)
                        r[p] = cs[p];
                    return r;
                }, { sel: act.selector, props: TRACKED_PROPS })
                    .catch(() => null);
            }
            let stepError;
            try {
                if (act.action === 'hover' && act.selector) {
                    await page.locator(act.selector).first().hover({ timeout: 5000 });
                    await page.waitForTimeout(act.ms ?? 350);
                }
                else if (act.action === 'click' && act.selector) {
                    await page.locator(act.selector).first().click({ timeout: 5000 });
                    await page.waitForTimeout(act.ms ?? 450);
                }
                else if (act.action === 'move_mouse') {
                    await page.mouse.move(act.x ?? 720, act.y ?? 450, { steps: 12 });
                    await page.waitForTimeout(act.ms ?? 300);
                }
                else if (act.action === 'scroll') {
                    await page.evaluate((y) => {
                        window.scrollTo({ top: y, behavior: 'instant' });
                        window.dispatchEvent(new Event('scroll'));
                    }, act.y ?? 600);
                    await page.waitForTimeout(act.ms ?? 500);
                }
                else if (act.action === 'wheel') {
                    await page.mouse.wheel(0, act.delta_y ?? act.y ?? 600);
                    await page.waitForTimeout(act.ms ?? 450);
                }
                else if ((act.action === 'type' || act.action === 'fill') && act.selector && act.text !== undefined) {
                    await page.locator(act.selector).first().fill(act.text, { timeout: 5000 });
                    await page.waitForTimeout(act.ms ?? 250);
                }
                else if (act.action === 'press' && (act.key || act.text)) {
                    await page.keyboard.press(act.key || act.text || 'Enter');
                    await page.waitForTimeout(act.ms ?? 250);
                }
                else if (act.action === 'select' && act.selector && act.text !== undefined) {
                    await page.locator(act.selector).first().selectOption(act.text, { timeout: 5000 });
                    await page.waitForTimeout(act.ms ?? 250);
                }
                else if (act.action === 'wait') {
                    await page.waitForTimeout(act.ms ?? 1000);
                }
            }
            catch (err) {
                stepError = err instanceof Error ? err.message : String(err);
            }
            let styleDiffs;
            if (act.selector && beforeStyles && !stepError) {
                const afterStyles = await page
                    .evaluate(({ sel, props }) => {
                    const el = document.querySelector(sel);
                    if (!el)
                        return null;
                    const cs = getComputedStyle(el);
                    const r = {};
                    for (const p of props)
                        r[p] = cs[p];
                    return r;
                }, { sel: act.selector, props: TRACKED_PROPS })
                    .catch(() => null);
                if (afterStyles) {
                    const diff = {};
                    for (const p of TRACKED_PROPS) {
                        if (beforeStyles[p] !== afterStyles[p]) {
                            diff[p] = { before: beforeStyles[p], after: afterStyles[p] };
                        }
                    }
                    if (Object.keys(diff).length > 0)
                        styleDiffs = diff;
                }
            }
            const domMutations = await page
                .evaluate(() => window.__scMutCount || 0)
                .catch(() => 0);
            let screenshot;
            if (act.capture_screenshot !== false) {
                const p = path.join(outDir, `step-${i + 1}-${act.action}.png`);
                await page.screenshot({ path: p, fullPage: false }).catch(() => { });
                screenshot = p;
            }
            steps.push({
                index: i + 1,
                action: act.action,
                target: act.selector || (act.x !== undefined ? `(${act.x},${act.y})` : `y=${act.delta_y ?? act.y ?? 0}`),
                screenshot,
                styleDiffs,
                domMutations,
                urlAfter: page.url(),
                ...(stepError ? { error: stepError } : {}),
            });
        }
    }
    finally {
        await browser.close();
    }
    return { url: params.url, outDir, steps };
}
