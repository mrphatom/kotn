export declare function generateDesignBlueprint(params: {
    brief: string;
    category?: string;
    mode?: 'dark' | 'light';
    requireWebgl?: boolean;
}): Promise<{
    brief: string;
    targetCategory: string;
    vaultPoolSize: number;
    nativeMatchCount: number;
    categoryPlaybook: {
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
    };
    referencesSelected: {
        slug: string;
        url: string;
        category: string;
        rating: number;
        mode: string | undefined;
        displayFont: string | undefined;
        bodyFont: string | undefined;
        heroPattern: string | undefined;
        hasWebgl: boolean | undefined;
        hasGsap: boolean | undefined;
        hasLenis: boolean | undefined;
        designSecret: string | null;
        selectionReason: string;
    }[];
    designDirection: {
        polarity: string;
        palette: {
            background: string;
            foreground: string;
            fgBgContrastRatio: number | null;
            contrastAutoAdjusted: boolean;
            accent: string;
            extractedColors: {
                hex: string;
                roles?: string[];
            }[];
            radii: {
                value: string;
            }[];
            spacingScale: {
                value: string;
            }[];
        };
        typography: {
            displayFont: string;
            bodyFont: string;
            monoFont: string;
            fluidRamp: {
                heroDisplay: string;
                sectionHeading: string;
                body: string;
                microLabel: string;
            };
            trackingRules: {
                display: string;
                heading: string;
                body: string;
                microLabel: string;
            };
            licensedWarnings: string[];
        };
        layoutArchitecture: {
            fromReference: string | null;
            heroPattern: string;
            breakpoints: number[];
            sectionCadence: {
                index: number;
                tag: string;
                heightPx: number | null;
                display: string;
                roleHint: string;
            }[];
        };
        motionAndScrollCoupling: {
            fromReference: string | null;
            lenisConfig: {
                autoRaf: boolean;
                lerp: number;
                smoothWheel: boolean;
                tickerSync: string;
            };
            easings: string[];
            durationsSec: number[];
            scrollCouplingChoreography: {
                role: string;
                classification: string;
                velocityRatio: number;
                implementation: string;
            }[];
        };
        webglDirection: {
            fromReference: string;
            engines: string[];
            customShaderCount: number;
            postProcessingPasses: string[];
            guardrail: string;
        } | null;
    };
    assetPlan: {
        openSource: import("../types.js").AssetRecommendation[];
        extractedMath: import("../types.js").AssetRecommendation[];
        lockedReferenceWarnings: import("../types.js").AssetRecommendation[];
    };
    installCommands: string[];
    autoInstallRule: string;
    trainedMotionGrammar: {
        categoryRecipes: import("./systemBrain.js").ScrollTriggerPattern[];
        globalTopScrollTriggers: {
            parallaxScrub: import("./systemBrain.js").ScrollTriggerPattern[];
            pinnedTrack: import("./systemBrain.js").ScrollTriggerPattern[];
            revealOnce: import("./systemBrain.js").ScrollTriggerPattern[];
        };
        topCubicBeziers: {
            value: string;
            count: number;
        }[];
        medianHoverDurationSec: number | null;
        topUniforms: string[];
        medianSectionHeightPx: number | null;
        recommendedGsapPlugins: string[];
        lenisSyncRecipe: string;
    };
    recommendedEffects: import("./effectPatterns.js").CraftEffectPattern[];
    craftPrinciples: import("./effectPatterns.js").CraftDesignPrinciple[];
    learnedLessons: import("../learning/selfLearner.js").LearnedLesson[];
    empiricalCraftModel: import("./craftPlaybook.js").EmpiricalCraftModel;
    vaultComposerHint: {
        tool: string;
        cli: string;
        note: string;
    };
    activeGuards: {
        hardBlockCount: number;
        warnCount: number;
        contextualCount: number;
        ruleIds: string[];
    };
}>;
