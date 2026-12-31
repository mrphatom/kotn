export interface EmpiricalCraftModel {
    derivedFromSites: number;
    compiledAt: string;
    colorSystem: {
        modeSplit: Record<string, number>;
        contrastStats: {
            min: number | null;
            median: number | null;
            max: number | null;
            wcagAaPassRate: number;
        };
        avgAccentCount: number;
        sampleVerifiedPairs: Array<{
            slug: string;
            category: string;
            bg: string;
            fg: string;
            contrast: number | null;
        }>;
    };
    typographySystem: {
        pairedFontRate: number;
        singleFamilyRate: number;
        h1ToBodyScaleRatio: {
            p25: number | null;
            median: number | null;
            p75: number | null;
        };
        topPairings: Array<{
            pair: string;
            count: number;
        }>;
        sampleLetterSpacings: Array<{
            slug: string;
            displayFont: string | null;
            h1LetterSpacing: string | null;
        }>;
    };
    gridAndSpacingSystem: {
        sectionHeightPx: {
            min: number | null;
            p25: number | null;
            median: number | null;
            p75: number | null;
            max: number | null;
        };
        radiusDistribution: Record<string, number>;
        topSpacingTokens: Array<{
            value: string;
            count: number;
        }>;
        displayModes: Array<{
            value: string;
            count: number;
        }>;
        topTokenPrefixes: Array<{
            prefix: string;
            count: number;
        }>;
    };
    microInteractions: {
        transitionsAnalyzed: number;
        medianHoverDurationSec: number | null;
        topCubicBeziers: Array<{
            value: string;
            count: number;
        }>;
        topTransitions: Array<{
            property: string;
            durationSec: number | null;
            easing: string | null;
            count: number;
        }>;
    };
    scrollAndMotionPhysics: {
        scrollTriggersAnalyzed: number;
        triggerKindCounts: Record<string, number>;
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
        lenisLerpRange: {
            min: number | null;
            median: number | null;
            max: number | null;
        };
        topGsapPlugins: Array<{
            value: string;
            count: number;
        }>;
        topGsapEasings: Array<{
            value: string;
            count: number;
        }>;
        medianDurationSec: number | null;
        pluginCooccurrences: Array<{
            pair: string;
            count: number;
        }>;
    };
    webglAnd3dDiscipline: {
        webglAdoptionRate: number;
        customShadersTotal: number;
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
    antiSlopSelfCheck: {
        activeRules: number;
        stagingRules: number;
        demotedRules: number;
        effectsLibrary: number;
        craftPrinciples: number;
        measuredCouplingHint: string;
    };
    perSiteStudies: Array<{
        slug: string;
        category: string;
        study: string;
    }>;
}
export declare function buildEmpiricalCraftModel(scope?: string): Promise<EmpiricalCraftModel>;
export type CraftDomainKey = keyof Pick<EmpiricalCraftModel, 'colorSystem' | 'typographySystem' | 'gridAndSpacingSystem' | 'microInteractions' | 'scrollAndMotionPhysics' | 'webglAnd3dDiscipline' | 'antiSlopSelfCheck'>;
export declare function getCraftModel(domain?: CraftDomainKey, scope?: string): Promise<EmpiricalCraftModel | {
    derivedFromSites: number;
    domain: "colorSystem" | "typographySystem" | "gridAndSpacingSystem" | "microInteractions" | "scrollAndMotionPhysics" | "webglAnd3dDiscipline" | "antiSlopSelfCheck";
    data: {
        modeSplit: Record<string, number>;
        contrastStats: {
            min: number | null;
            median: number | null;
            max: number | null;
            wcagAaPassRate: number;
        };
        avgAccentCount: number;
        sampleVerifiedPairs: Array<{
            slug: string;
            category: string;
            bg: string;
            fg: string;
            contrast: number | null;
        }>;
    } | {
        pairedFontRate: number;
        singleFamilyRate: number;
        h1ToBodyScaleRatio: {
            p25: number | null;
            median: number | null;
            p75: number | null;
        };
        topPairings: Array<{
            pair: string;
            count: number;
        }>;
        sampleLetterSpacings: Array<{
            slug: string;
            displayFont: string | null;
            h1LetterSpacing: string | null;
        }>;
    } | {
        sectionHeightPx: {
            min: number | null;
            p25: number | null;
            median: number | null;
            p75: number | null;
            max: number | null;
        };
        radiusDistribution: Record<string, number>;
        topSpacingTokens: Array<{
            value: string;
            count: number;
        }>;
        displayModes: Array<{
            value: string;
            count: number;
        }>;
        topTokenPrefixes: Array<{
            prefix: string;
            count: number;
        }>;
    } | {
        transitionsAnalyzed: number;
        medianHoverDurationSec: number | null;
        topCubicBeziers: Array<{
            value: string;
            count: number;
        }>;
        topTransitions: Array<{
            property: string;
            durationSec: number | null;
            easing: string | null;
            count: number;
        }>;
    } | {
        scrollTriggersAnalyzed: number;
        triggerKindCounts: Record<string, number>;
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
        lenisLerpRange: {
            min: number | null;
            median: number | null;
            max: number | null;
        };
        topGsapPlugins: Array<{
            value: string;
            count: number;
        }>;
        topGsapEasings: Array<{
            value: string;
            count: number;
        }>;
        medianDurationSec: number | null;
        pluginCooccurrences: Array<{
            pair: string;
            count: number;
        }>;
    } | {
        webglAdoptionRate: number;
        customShadersTotal: number;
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
    } | {
        activeRules: number;
        stagingRules: number;
        demotedRules: number;
        effectsLibrary: number;
        craftPrinciples: number;
        measuredCouplingHint: string;
    };
}>;
