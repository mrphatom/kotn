import type { Page } from 'playwright';
import type { DomReport } from '../types.js';
export declare function extractDomReport(page: Page): Promise<DomReport>;
