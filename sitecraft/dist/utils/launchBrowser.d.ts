import { type Browser } from 'playwright';
export declare const CHROMIUM_WEBGL_ARGS: string[];
export declare function launchCraftBrowser(opts?: {
    headless?: boolean;
    cdpUrl?: string;
}): Promise<{
    browser: Browser;
    isExternalCdp: boolean;
}>;
