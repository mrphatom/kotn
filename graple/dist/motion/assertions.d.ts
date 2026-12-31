import type { AuditIssue } from '../types.js';
/**
 * Checks common real-world GSAP / Lenis / sticky-scroll failure modes statically
 * before a page even hits headless Chromium.
 */
export declare function checkMotionFailureModes(code: string, file?: string): AuditIssue[];
