export declare const GRAPLE_DNA_PATH: string;
export interface SiteDesignDNA {
    slug: string;
    url: string;
    category: string;
    subcategories: string[];
    mode: string;
    rating: number;
    favorite: boolean;
    colorFormula: {
        background: string | null;
        foreground: string | null;
        contrastRatio: number | null;
        accents: string[];
        gradientCount: number;
        sampleGradients: string[];
    };
    typographyFormula: {
        displayFont: string | null;
        bodyFont: string | null;
        monoFont: string | null;
        h1SizePx: number | null;
        bodySizePx: number | null;
        scaleRatio: number | null;
        h1LetterSpacing: string | null;
        licensedWarnings: string[];
    };
    layoutFormat: {
        heroPattern: string | null;
        sectionCount: number;
        sectionCadence: Array<{
            tag: string;
            heightPx: number | null;
            display: string;
        }>;
        breakpoints: number[];
        radiusSignature: string;
        topRadii: string[];
        topSpacing: string[];
    };
    motionSecret: {
        hasGsap: boolean;
        hasLenis: boolean;
        lenisLerp: number | null;
        gsapPlugins: string[];
        easings: string[];
        durationsSec: number[];
        interactionCount: number;
    };
    webglSecret: {
        hasWebgl: boolean;
        engines: string[];
        customShaderCount: number;
        postProcessingPasses: string[];
        uniformCount: number;
    };
    designSecret: string;
}
export interface CompiledDesignDNA {
    compiledAt: string;
    totalSites: number;
    sites: SiteDesignDNA[];
    byCategory: Record<string, {
        count: number;
        modeSplit: Record<string, number>;
        topFontPairings: Array<{
            pair: string;
            count: number;
        }>;
        topColorPairs: Array<{
            bg: string;
            fg: string;
            contrast: number | null;
            from: string;
        }>;
        heroPatterns: Array<{
            pattern: string;
            count: number;
        }>;
        avgScaleRatio: number | null;
        topGsapPlugins: string[];
        topEasings: string[];
        medianDurationSec: number | null;
        webglRate: number;
    }>;
    globalStats: {
        topFontPairings: Array<{
            pair: string;
            count: number;
        }>;
        topHeroPatterns: Array<{
            pattern: string;
            count: number;
        }>;
        topGsapPlugins: Array<{
            plugin: string;
            count: number;
        }>;
        topEasings: Array<{
            easing: string;
            count: number;
        }>;
        radiusDistribution: Record<string, number>;
    };
}
export declare function compileVaultDesignDNA(): Promise<CompiledDesignDNA>;
export declare function loadCompiledDesignDNA(): Promise<CompiledDesignDNA | null>;
