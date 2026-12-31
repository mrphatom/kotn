export interface AuditFinding {
    severity: 'critical' | 'serious' | 'minor';
    test: string;
    selector?: string;
    evidence: string;
    fix?: string;
}
export declare function inspectSpacingLive(params: {
    url?: string;
    html?: string;
    viewports?: Array<{
        width: number;
        height: number;
    }>;
    spacingScale?: number;
    tolerance?: number;
}): Promise<{
    source: string;
    pass: boolean;
    summary: {
        critical: number;
        serious: number;
        minor: number;
    };
    viewports: {
        viewport: string;
        overflowX: boolean;
        findings: AuditFinding[];
        metrics: Record<string, number>;
    }[];
}>;
export declare function checkComprehension(params: {
    screen: string;
    surface?: 'screen' | 'slide' | 'document' | 'workspace' | 'phone';
    headline?: string;
    subtitle?: string;
    body?: string[];
    actions?: string[];
    fields?: string[];
    navigation?: string[];
    rows?: Array<{
        title: string;
        detail?: string;
    }>;
    code?: string;
    knownTerms?: string[];
    previousFindings?: Array<{
        test: string;
        severity: string;
        evidence: string;
    }>;
}): Promise<{
    findings: AuditFinding[];
    copySuggestions?: string[] | undefined;
    previousDelta?: Record<string, number> | undefined;
    estimatedExplainSeconds: number;
    measured: {
        wordCount: number;
        actionsCount: number;
        fieldsCount: number;
        rowsCount: number;
        teamBannedWordsChecked: number;
        teamApprovedWordsLoaded: number;
    };
    requiresScreenshotReview?: boolean | undefined;
    slideNote?: string | undefined;
    screen: string;
    surface: "screen" | "slide" | "document" | "workspace" | "phone";
    pass: boolean;
}>;
export declare function reviewDashboardStructure(params: {
    screen: string;
    source: string;
}): {
    screen: string;
    pass: boolean;
    findings: AuditFinding[];
};
export declare function reviewSvg(params: {
    svg?: string;
    icons?: Array<{
        name: string;
        svg: string;
    }>;
    intent?: string;
    sizes?: number[];
}): Promise<{
    intent: string;
    count: number;
    items: {
        name: string;
        pathCount: number;
        viewBox: string | null;
        strokeWidths: string[];
    }[];
    opticalReports: {
        name: string;
        fillRatioPct: number;
        centeredOffsetPct: number;
    }[];
    strokeWidths: string[];
    renderSheetPng: string;
    pass: boolean;
    findings: AuditFinding[];
}>;
export declare function checkFirstVisit(params: {
    url: string;
    task?: string;
}): Promise<{
    url: string;
    task: string;
    pass: boolean;
    blockersRanked: string[];
    walks: {
        persona: string;
        passed: boolean;
        metrics: Record<string, unknown>;
        blockers: string[];
    }[];
}>;
