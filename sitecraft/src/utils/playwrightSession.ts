import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Browser, BrowserContext, Page } from 'playwright';
import { launchCraftBrowser } from './launchBrowser.js';
import { getBrowserInitScript } from '../hooks/browserHooks.js';
import { extractDeepWebGL } from '../extractors/webglDeep.js';

interface ActiveSession {
  id: string;
  browser: Browser;
  context: BrowserContext;
  page: Page;
  isExternalCdp: boolean;
  outDir: string;
  createdAt: string;
  lastUsedAt: number;
  consoleErrors: string[];
  failedRequests: string[];
}

const sessions = new Map<string, ActiveSession>();
const SESSION_TTL_MS = 15 * 60 * 1000;

async function reapIdleSessions() {
  const now = Date.now();
  for (const [id, s] of sessions.entries()) {
    if (now - s.lastUsedAt > SESSION_TTL_MS) {
      await closePlaywrightSession(id).catch(() => {});
    }
  }
}

const cleanupAllSessions = () => {
  for (const [, s] of sessions.entries()) {
    try {
      if (s.isExternalCdp) void s.page.close();
      else void s.browser.close();
    } catch {}
  }
  sessions.clear();
};
process.once('SIGINT', cleanupAllSessions);
process.once('SIGTERM', cleanupAllSessions);
process.once('beforeExit', cleanupAllSessions);

export async function openPlaywrightSession(params: {
  url: string;
  viewport_width?: number;
  viewport_height?: number;
  cdp_url?: string;
  headless?: boolean;
  out_dir?: string;
}) {
  await reapIdleSessions();
  const id = `pw_${crypto.randomBytes(4).toString('hex')}`;
  const outDir = params.out_dir || path.resolve('/tmp', `sitecraft-session-${id}`);
  await fs.mkdir(outDir, { recursive: true });

  const { browser, isExternalCdp } = await launchCraftBrowser({
    headless: params.headless ?? true,
    cdpUrl: params.cdp_url,
  });

  const context = isExternalCdp
    ? browser.contexts()[0] || (await browser.newContext())
    : await browser.newContext({
        viewport: { width: params.viewport_width ?? 1440, height: params.viewport_height ?? 900 },
        deviceScaleFactor: 1,
      });

  const page = await context.newPage();
  await page.addInitScript(getBrowserInitScript());

  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  page.on('requestfailed', (r) => failedRequests.push(`${r.url()} (${r.failure()?.errorText || 'failed'})`));

  await page.goto(params.url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(1600);

  const shotPath = path.join(outDir, 'initial.png');
  await page.screenshot({ path: shotPath, fullPage: false });

  sessions.set(id, {
    id,
    browser,
    context,
    page,
    isExternalCdp,
    outDir,
    createdAt: new Date().toISOString(),
    lastUsedAt: Date.now(),
    consoleErrors,
    failedRequests,
  });

  return {
    sessionId: id,
    url: page.url(),
    title: await page.title(),
    outDir,
    initialScreenshot: shotPath,
    consoleErrorsCount: consoleErrors.length,
    failedRequestsCount: failedRequests.length,
  };
}

export interface PlaywrightStep {
  action:
    | 'goto'
    | 'click'
    | 'hover'
    | 'fill'
    | 'select'
    | 'press'
    | 'mouse_move'
    | 'wheel'
    | 'scroll'
    | 'set_viewport'
    | 'emulate_media'
    | 'wait'
    | 'wait_for_selector'
    | 'screenshot'
    | 'evaluate'
    | 'inspect_webgl'
    | 'sample_raf'
    | 'get_console';
  url?: string;
  selector?: string;
  text?: string;
  key?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color_scheme?: 'light' | 'dark' | 'no-preference';
  reduced_motion?: 'reduce' | 'no-preference';
  delta_y?: number;
  ms?: number;
  script?: string;
  full_page?: boolean;
}

export async function execPlaywrightSteps(sessionId: string, steps: PlaywrightStep[]) {
  const s = sessions.get(sessionId);
  if (!s) throw new Error(`Playwright session '${sessionId}' not found. Open one first with sitecraft_playwright_open.`);
  s.lastUsedAt = Date.now();

  const results: Array<Record<string, unknown>> = [];

  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    try {
      if (st.action === 'goto' && st.url) {
        await s.page.goto(st.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => {});
        results.push({ step: i + 1, action: 'goto', url: s.page.url() });
      } else if (st.action === 'click' && st.selector) {
        await s.page.locator(st.selector).first().click({ timeout: 6000 });
        await s.page.waitForTimeout(st.ms ?? 300);
        results.push({ step: i + 1, action: 'click', selector: st.selector, url: s.page.url() });
      } else if (st.action === 'hover' && st.selector) {
        await s.page.locator(st.selector).first().hover({ timeout: 6000 });
        await s.page.waitForTimeout(st.ms ?? 250);
        results.push({ step: i + 1, action: 'hover', selector: st.selector });
      } else if (st.action === 'fill' && st.selector && st.text !== undefined) {
        await s.page.locator(st.selector).first().fill(st.text, { timeout: 6000 });
        results.push({ step: i + 1, action: 'fill', selector: st.selector });
      } else if (st.action === 'select' && st.selector && st.text !== undefined) {
        await s.page.locator(st.selector).first().selectOption(st.text, { timeout: 6000 });
        results.push({ step: i + 1, action: 'select', selector: st.selector, value: st.text });
      } else if (st.action === 'press' && st.key) {
        await s.page.keyboard.press(st.key);
        results.push({ step: i + 1, action: 'press', key: st.key });
      } else if (st.action === 'set_viewport') {
        const w = st.width ?? 1440;
        const h = st.height ?? 900;
        await s.page.setViewportSize({ width: w, height: h });
        await s.page.waitForTimeout(st.ms ?? 300);
        results.push({ step: i + 1, action: 'set_viewport', width: w, height: h });
      } else if (st.action === 'emulate_media') {
        await s.page.emulateMedia({
          ...(st.color_scheme ? { colorScheme: st.color_scheme } : {}),
          ...(st.reduced_motion ? { reducedMotion: st.reduced_motion } : {}),
        });
        await s.page.waitForTimeout(st.ms ?? 250);
        results.push({ step: i + 1, action: 'emulate_media', colorScheme: st.color_scheme, reducedMotion: st.reduced_motion });
      } else if (st.action === 'get_console') {
        results.push({ step: i + 1, action: 'get_console', consoleErrors: [...s.consoleErrors], failedRequests: [...s.failedRequests] });
      } else if (st.action === 'mouse_move') {
        await s.page.mouse.move(st.x ?? 720, st.y ?? 450, { steps: 10 });
        await s.page.waitForTimeout(st.ms ?? 200);
        results.push({ step: i + 1, action: 'mouse_move', x: st.x ?? 720, y: st.y ?? 450 });
      } else if (st.action === 'wheel') {
        await s.page.mouse.wheel(0, st.delta_y ?? 600);
        await s.page.waitForTimeout(st.ms ?? 450);
        const y = await s.page.evaluate(() => window.scrollY);
        results.push({ step: i + 1, action: 'wheel', deltaY: st.delta_y ?? 600, scrollY: y });
      } else if (st.action === 'scroll') {
        await s.page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), st.y ?? 600);
        await s.page.waitForTimeout(st.ms ?? 400);
        results.push({ step: i + 1, action: 'scroll', scrollY: st.y ?? 600 });
      } else if (st.action === 'wait') {
        await s.page.waitForTimeout(st.ms ?? 1000);
        results.push({ step: i + 1, action: 'wait', ms: st.ms ?? 1000 });
      } else if (st.action === 'wait_for_selector' && st.selector) {
        await s.page.waitForSelector(st.selector, { timeout: st.ms ?? 8000 });
        results.push({ step: i + 1, action: 'wait_for_selector', selector: st.selector });
      } else if (st.action === 'screenshot') {
        const p = path.join(s.outDir, `step-${Date.now()}-${i + 1}.png`);
        await s.page.screenshot({ path: p, fullPage: Boolean(st.full_page) });
        results.push({ step: i + 1, action: 'screenshot', filePath: p });
      } else if (st.action === 'evaluate' && st.script) {
        const val = await s.page.evaluate(st.script);
        results.push({ step: i + 1, action: 'evaluate', result: val });
      } else if (st.action === 'inspect_webgl') {
        const webgl = await extractDeepWebGL(s.page, s.outDir, { captureFrames: true, exportGltf: true });
        results.push({
          step: i + 1,
          action: 'inspect_webgl',
          contexts: webgl.contexts,
          enginesDetected: webgl.enginesDetected,
          sceneGraphs: webgl.sceneGraphs,
          gltfPath: webgl.gltfPath,
          canvasFrames: webgl.canvasFrames,
          shadersCount: webgl.shaders.length,
          activeShadersCount: webgl.shaders.filter((sh) => sh.usedInActiveProgram).length,
        });
      } else if (st.action === 'sample_raf') {
        const tracks = await s.page.evaluate((ms) => {
          const fn = (window as unknown as { __SITECRAFT_SAMPLE_RAF__?: (d: number) => Promise<unknown[]> })
            .__SITECRAFT_SAMPLE_RAF__;
          return fn ? fn(ms) : [];
        }, st.ms ?? 900);
        results.push({ step: i + 1, action: 'sample_raf', animatedTracks: tracks });
      }
    } catch (err) {
      results.push({
        step: i + 1,
        action: st.action,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    sessionId,
    url: s.page.url(),
    consoleErrors: s.consoleErrors.slice(-10),
    failedRequests: s.failedRequests.slice(-10),
    results,
  };
}

export async function closePlaywrightSession(sessionId: string) {
  const s = sessions.get(sessionId);
  if (!s) return { closed: false, error: `Session '${sessionId}' not found` };
  sessions.delete(sessionId);
  try {
    if (s.isExternalCdp) {
      await s.page.close();
    } else {
      await s.browser.close();
    }
  } catch {}
  return {
    closed: true,
    sessionId,
    outDir: s.outDir,
    consoleErrors: s.consoleErrors,
    failedRequests: s.failedRequests,
  };
}
