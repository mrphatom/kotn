export declare const GRAPLE_BRAIN_PATH: string;
export interface ScrollTriggerPattern {
    start: string | null;
    end: string | null;
    scrub: string | null;
    pin: boolean;
    toggleActions: string | null;
    once: boolean;
    kind: 'parallax-scrub' | 'pinned-track' | 'reveal-once' | 'reveal-reversible' | 'scroll-progress';
    sourceSlug: string;
    raw: string;
}
export interface TransitionSignature {
    property: string;
    durationSec: number | null;
    easing: string | null;
    count: number;
}
export interface SystemBrain {
    compiledAt: string;
    totals: {
        humanSites: number;
        scrollTriggersMined: number;
        interactionsMined: number;
        cssVarsMined: number;
        easingsMined: number;
        webglUniformsMined: number;
        customShadersMined: number;
        sectionsMined: number;
        effectsLibrary: number;
        craftPrinciples: number;
        freeLibraries: number;
        activeLedgerRules: number;
        stagingLedgerRules: number;
        demotedLedgerRules: number;
    };
    motionGrammar: {
        scrollTriggerByKind: Record<string, {
            count: number;
            samples: ScrollTriggerPattern[];
        }>;
        scrollCouplingMeasured?: Record<string, {
            count: number;
            avgVelocityRatio: number;
            sampleSelector: string;
        }>;
        topStartAnchors: Array<{
            value: string;
            count: number;
        }>;
        topEndAnchors: Array<{
            value: string;
            count: number;
        }>;
        topToggleActions: Array<{
            value: string;
            count: number;
        }>;
        scrubPatterns: Array<{
            value: string;
            count: number;
        }>;
        topGsapPlugins: Array<{
            value: string;
            count: number;
        }>;
        topGsapEasings: Array<{
            value: string;
            count: number;
        }>;
        medianDurationSec: number | null;
        lenisLerpRange: {
            min: number | null;
            median: number | null;
            max: number | null;
        };
    };
    microInteractionGrammar: {
        topTransitions: TransitionSignature[];
        topCubicBeziers: Array<{
            value: string;
            count: number;
        }>;
        medianHoverDurationSec: number | null;
    };
    webglGrammar: {
        topUniforms: Array<{
            value: string;
            count: number;
        }>;
        topPostProcessing: Array<{
            value: string;
            count: number;
        }>;
        topEngines: Array<{
            value: string;
            count: number;
        }>;
    };
    layoutGrammar: {
        sectionHeightStats: {
            min: number | null;
            p25: number | null;
            median: number | null;
            p75: number | null;
            max: number | null;
        };
        displayModes: Array<{
            value: string;
            count: number;
        }>;
        topSpacingTokens: Array<{
            value: string;
            count: number;
        }>;
        topRadiusTokens: Array<{
            value: string;
            count: number;
        }>;
        designSystemTokenPrefixes: Array<{
            prefix: string;
            count: number;
        }>;
    };
    byCategory: Record<string, {
        siteCount: number;
        motionRecipes: ScrollTriggerPattern[];
        topEasings: string[];
        topPlugins: string[];
        recommendedEffects: string[];
        craftPrincipleIds: string[];
        topUniforms: string[];
        medianSectionHeightPx: number | null;
        webglRate: number;
    }>;
}
export declare function compileSystemBrain(): Promise<SystemBrain>;
export declare function loadSystemBrain(): Promise<SystemBrain | null>;
