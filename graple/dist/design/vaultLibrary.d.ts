export declare const GRAPLE_VAULT_LIBRARY_PATH: string;
export type ComposeStrategy = 'direct' | 'combine' | 'elevate';
export interface VaultFullReferenceRecord {
    slug: string;
    url: string;
    title: string;
    category: string;
    subcategories: string[];
    mode: string;
    rating: number;
    favorite: boolean;
    tags: string[];
    vibe: string;
    notes: string[];
    strengths: string[];
    assets: {
        captureDirs: string[];
        thumbnails: {
            desktop?: string;
            mobile?: string;
        };
        gltfPath: string | null;
        canvasCount: number;
        svgCount: number;
        videoCount: number;
        frameworkPayloads: string[];
        libraries: string[];
    };
    designSystem: {
        pageBackground: string | null;
        pageText: string | null;
        cssVariables: Record<string, string>;
        colors: Array<Record<string, unknown>>;
        gradients: Array<Record<string, unknown>>;
        radii: Array<Record<string, unknown>>;
        spacingScale: Array<Record<string, unknown>>;
        breakpointsDetected: number[];
        typography: {
            displayFont: string | null;
            bodyFont: string | null;
            monoFont: string | null;
            licensedHostWarnings: string[];
            scale: Array<Record<string, unknown>>;
        };
    };
    pagesAndSections: {
        heroPattern: string | null;
        sectionCount: number;
        sections: Array<Record<string, unknown>>;
        headings: Array<Record<string, unknown>>;
        landmarks: Array<Record<string, unknown>>;
    };
    motionSystem: {
        lenisDetected: boolean;
        lenisOptions: Record<string, unknown> | null;
        pinSpacerCount: number;
        gsapPlugins: string[];
        gsapEasings: string[];
        gsapDurations: number[];
        scrollTriggerConfigs: string[];
        scrollMotionHighlights: Array<Record<string, unknown>>;
        scrollCouplingCurves: Array<Record<string, unknown>>;
        keyframes: Array<Record<string, unknown>>;
        interactions: Array<Record<string, unknown>>;
    };
    webglSystem: {
        enginesDetected: string[];
        contextsCount: number;
        totalDrawCalls: number;
        customShaderCount: number;
        activeShaderCount: number;
        postProcessingPasses: string[];
        threeMaterials: string[];
        shaderUniformNames: string[];
        sampleUniforms: Array<Record<string, unknown>>;
        sceneSummary: Array<Record<string, unknown>>;
    };
    capabilities: string[];
}
export interface CompiledVaultLibrary {
    compiledAt: string;
    totalReferences: number;
    capabilityCounts: Record<string, number>;
    references: VaultFullReferenceRecord[];
}
export declare function compileVaultLibrary(): Promise<CompiledVaultLibrary>;
export declare function loadVaultLibrary(): Promise<CompiledVaultLibrary>;
export declare function getVaultReferenceFull(slug: string): Promise<VaultFullReferenceRecord | null>;
/**
 * Multi-reference section composer:
 * Inspects the ENTIRE Vault library, picks 1 or more best-matching references
 * per layer/section (NOT locked to a single primary or backup site), and returns
 * the full build dossier for direct use, multi-site combination, or elevation.
 */
export declare function composeFromVaultLibrary(params: {
    brief: string;
    category?: string;
    mode?: 'dark' | 'light';
    strategy?: ComposeStrategy;
    picks?: Partial<Record<'hero' | 'sections' | 'motion' | 'webgl' | 'microInteractions' | 'designSystem' | 'footer', string[]>>;
    maxPerRole?: number;
}): Promise<{
    brief: string;
    strategy: ComposeStrategy;
    strategyGuidance: string;
    totalVaultReferencesScanned: number;
    capabilityCoverage: Record<string, number>;
    selections: Record<string, {
        slug: string;
        url: string;
        category: string;
        rating: number;
        score: number;
        extract: Record<string, unknown>;
    }[]>;
    elevationKit: {
        recommendedEffects: import("./effectPatterns.js").CraftEffectPattern[];
        craftPrinciples: import("./effectPatterns.js").CraftDesignPrinciple[];
    } | null;
}>;
