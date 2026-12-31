import { chromium } from 'playwright';
export const CHROMIUM_WEBGL_ARGS = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--enable-webgl2',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
];
export async function launchCraftBrowser(opts = {}) {
    if (opts.cdpUrl) {
        const browser = await chromium.connectOverCDP(opts.cdpUrl);
        return { browser, isExternalCdp: true };
    }
    const browser = await chromium.launch({
        headless: opts.headless ?? true,
        args: CHROMIUM_WEBGL_ARGS,
    });
    return { browser, isExternalCdp: false };
}
