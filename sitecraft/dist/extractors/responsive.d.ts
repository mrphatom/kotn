import type { Page } from 'playwright';
import type { ResponsiveSnapshot } from '../types.js';
export declare function captureResponsiveLadder(page: Page, screenshotDir: string, ladder?: {
    width: number;
    height: number;
}[]): Promise<ResponsiveSnapshot[]>;
