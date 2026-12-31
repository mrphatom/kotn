import type { AuditIssue } from '../types.js';
export declare function auditCodeContent(params: {
    code: string;
    file?: string;
    scope?: string;
    ignoreMode?: boolean;
}): Promise<{
    passed: boolean;
    bypassed?: boolean;
    mode?: string;
    hardBlockCount: number;
    warnCount: number;
    contextualCount: number;
    issues: AuditIssue[];
    featuresDetected: string[];
}>;
