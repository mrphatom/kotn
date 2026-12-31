export type RuleStatus = 'active' | 'staging' | 'demoted' | 'disabled';
export type RuleSeverity = 'hard-block' | 'warn' | 'contextual';
export type DetectorKind = 'ast' | 'css' | 'dom' | 'scroll' | 'motif';
export type RuleOrigin = 'empirical' | 'skill' | 'web' | 'motion-assertion';
export interface RuleSource {
    name: string;
    origin: RuleOrigin;
    ref: string;
}
export interface GrapleRule {
    id: string;
    title: string;
    description: string;
    status: RuleStatus;
    severity: RuleSeverity;
    detector: {
        kind: DetectorKind;
        /** Pattern keywords, regex strings, or motif feature IDs evaluated by static/DOM scanners */
        spec: {
            regex?: string;
            flags?: string;
            excludeIfPresent?: string;
            allOf?: string[];
            anyOf?: string[];
            forbiddenCssProps?: string[];
            message?: string;
            fix?: string;
        };
    };
    scopes: string[];
    sources: RuleSource[];
    empiricalLift?: number;
    humanCleanExamples?: string[];
    whenToApply?: string;
    avoidWhen?: string;
    lastVerifiedAt?: string;
    staleAfterDays?: number;
    updatedAt: string;
}
export interface RuleConflict {
    id: string;
    ruleId: string;
    existingSource: string;
    incomingSource: string;
    resolution: 'kept-existing' | 'merged-sources' | 'demoted-to-contextual' | 'upgraded-severity' | 'staged';
    reason: string;
    timestamp: string;
}
export interface SlopFeatureVector {
    slug: string;
    url: string;
    category: string;
    capturedAt: string;
    features: string[];
    source: 'human' | 'slop';
    metrics?: {
        cardCount?: number;
        hasWebgl?: boolean;
        hasGsap?: boolean;
        hasLenis?: boolean;
        displayFont?: string;
        bodyFont?: string;
        bgHex?: string;
        accentHex?: string;
        sectionCount?: number;
    };
}
export interface LiftScore {
    feature: string;
    scope: string;
    slopRate: number;
    humanRate: number;
    lift: number;
    slopCount: number;
    humanCount: number;
    confidence: 'high' | 'medium' | 'low';
}
export interface MotifScore {
    features: string[];
    scope: string;
    slopRate: number;
    humanRate: number;
    lift: number;
    slopCount: number;
    humanCount: number;
}
export interface AuditIssue {
    ruleId: string;
    severity: RuleSeverity;
    file?: string;
    line?: number;
    excerpt: string;
    message: string;
    fix?: string;
    source?: string;
}
export interface AssetRecommendation {
    bucket: 'open-source' | 'extracted-math' | 'locked-reference';
    category: string;
    name: string;
    usage: string;
    licenseNote: string;
}
export interface CalibrationReport {
    timestamp: string;
    slopTotal: number;
    humanTotal: number;
    slopCaught: number;
    humanFalsePositives: number;
    truePositiveRate: number;
    falsePositiveRate: number;
    perRule: Array<{
        ruleId: string;
        slopHits: number;
        humanHits: number;
        precision: number;
    }>;
    passed: boolean;
}
