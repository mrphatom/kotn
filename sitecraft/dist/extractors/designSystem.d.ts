import type { Page } from 'playwright';
import type { DesignSystemReport } from '../types.js';
export declare function extractDesignSystem(page: Page): Promise<DesignSystemReport>;
