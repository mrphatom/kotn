import type { BundleForensicsReport } from '../extractors/bundleForensics.js';
import type { DeepWebGLResult } from '../extractors/webglDeep.js';
import type { FullCaptureResult } from '../types.js';
export declare const VAULT_ROOT: string;
export declare const VAULT_ENTRIES_DIR: string;
export declare const VAULT_THUMBS_DIR: string;
export declare const VAULT_INDEX_PATH: string;
export declare const VAULT_PREFERENCES_PATH: string;
export type PreferenceArea = 'hero' | 'navbar' | 'buttons' | 'typography' | 'layout' | 'motion' | 'interactive' | 'footer' | 'colors' | 'general';
export interface VaultPreference {
    id: string;
    rule: string;
    categories: string[];
    area: PreferenceArea;
    whenToApply: string;
    avoidWhen?: string;
    sourceExample?: string;
    confidence: 'confirmed' | 'observed';
    timesApplied: number;
    createdAt: string;
    updatedAt: string;
}
export interface VaultCategoryDefinition {
    id: string;
    label: string;
    aliases: string[];
    keywords: RegExp;
    nativeDesignCue: string;
}
export declare const VAULT_CATEGORIES: VaultCategoryDefinition[];
export declare function normalizeCategory(input?: string | null): string | undefined;
export declare function inferCategoryFromText(text: string): {
    category: string;
    subcategories: string[];
};
export interface VaultEntry {
    slug: string;
    url: string;
    hostname: string;
    title: string;
    description: string;
    capturedAt: string;
    updatedAt: string;
    captureDirs: string[];
    thumbnails: {
        desktop?: string;
        mobile?: string;
    };
    category: string;
    subcategories?: string[];
    rating: number;
    favorite: boolean;
    mode: 'dark' | 'light' | 'unknown';
    tags: string[];
    vibe: string;
    strengths: string[];
    notes: string[];
    stack: {
        libraries: string[];
        frameworkPayloads: string[];
        scrollHeight: number;
        wordCount: number;
        canvasCount: number;
        svgCount: number;
        videoCount: number;
    };
    design: {
        pageBackground: string | null;
        pageText: string | null;
        cssVariables: Record<string, string>;
        colors: Array<{
            hex: string;
            oklch: string;
            roles: string[];
            count: number;
        }>;
        gradients: Array<{
            value: string;
            count: number;
        }>;
        radii: Array<{
            value: string;
            count: number;
        }>;
        shadows: Array<{
            value: string;
            count: number;
        }>;
        spacingScale: Array<{
            value: string;
            count: number;
        }>;
        breakpointsDetected: number[];
        easingsAndDurations: {
            easings: Array<{
                value: string;
                count: number;
            }>;
            durations: Array<{
                value: string;
                count: number;
            }>;
        };
    };
    typography: {
        displayFont: string | null;
        bodyFont: string | null;
        monoFont: string | null;
        loadedFontsCount: number;
        licensedHostWarnings: string[];
        scale: Array<{
            tag: string;
            fontFamily: string;
            fontSize: string;
            fontWeight: string;
            lineHeight: string;
            letterSpacing: string;
            sample: string;
        }>;
    };
    layout: {
        heroPattern: string;
        sectionCount: number;
        sections: Array<{
            index: number;
            tag: string;
            id: string;
            rect: {
                x: number;
                y: number;
                width: number;
                height: number;
            };
            display: string;
            position: string;
            heading: string;
        }>;
        headings: Array<{
            level: number;
            text: string;
        }>;
        landmarks: Array<{
            tag: string;
            role: string;
            ariaLabel: string;
        }>;
        inlineSvgCount: number;
    };
    motion: {
        lenisDetected: boolean;
        lenisOptions: Record<string, unknown> | null;
        pinSpacerCount: number;
        gsapPlugins: string[];
        gsapEasings: string[];
        gsapDurations: number[];
        scrollTriggerConfigs: string[];
        scrollCouplingCurves?: Array<{
            selector: string;
            tag: string;
            classification: string;
            velocityRatio: number;
            plateauSteps: number;
            ancestorOverflowHidden: boolean;
            hasStickyAncestor: boolean;
            scrollSpanPct: [number, number];
        }>;
        gsapCallsCount: number;
        keyframes: Array<{
            name: string;
            body: string;
        }>;
        scrollMotionHighlights: Array<{
            scrollPct: number;
            changedCount: number;
            samples: Array<{
                selector: string;
                transformBefore: string;
                transformAfter: string;
                opacityBefore: string;
                opacityAfter: string;
            }>;
        }>;
        rafSampleCount: number;
        interactions: Array<{
            selector: string;
            tag: string;
            text: string;
            cursor: string;
            transition: string;
            changes: Record<string, {
                before: string;
                after: string;
            }>;
        }>;
    };
    webgl: {
        enginesDetected: string[];
        contextsCount: number;
        totalDrawCalls: number;
        customShaderCount: number;
        activeShaderCount: number;
        postProcessingPasses: string[];
        threeMaterials: string[];
        shaderUniformNames: string[];
        sampleUniforms: Array<{
            name: string;
            setter: string;
            sampleValue: unknown;
        }>;
        sceneSummary: Array<{
            canvasSize: string;
            totalMeshes: number;
            totalTriangles: number;
            lightsCount: number;
            camera?: {
                type: string;
                fov?: number;
                position?: number[];
            };
        }>;
        gpuStats?: {
            totalFboPasses: number;
            totalInstancedDraws: number;
            maxInstanceCount: number;
            totalUploadedBufferKb: number;
            gpuTexturesCount: number;
        };
        gltfPath?: string;
    };
}
export interface VaultIndexItem {
    slug: string;
    url: string;
    hostname: string;
    title: string;
    updatedAt: string;
    category: string;
    subcategories: string[];
    rating: number;
    favorite: boolean;
    mode: 'dark' | 'light' | 'unknown';
    tags: string[];
    vibe: string;
    libraries: string[];
    heroPattern: string;
    displayFont: string | null;
    bodyFont: string | null;
    bgHex: string | null;
    accentHex: string | null;
    hasWebgl: boolean;
    hasGsap: boolean;
    hasLenis: boolean;
    sectionCount: number;
    customShaderCount: number;
    desktopThumb?: string;
}
export declare function sanitizeSlug(raw: string): string;
export declare function slugifyUrl(urlStr: string): string;
export declare function loadVaultEntry(slug: string): Promise<VaultEntry | null>;
export declare function recordCaptureToVault(capture: Omit<FullCaptureResult, 'briefMarkdown'> & {
    jobId?: string;
    gltfPath?: string;
}, extras?: {
    bundleForensics?: BundleForensicsReport;
    deepWebgl?: DeepWebGLResult;
    rafTracks?: unknown[];
    tags?: string[];
    vibe?: string;
    category?: string;
    subcategories?: string[];
    rating?: number;
    favorite?: boolean;
    notes?: string[];
    slugOverride?: string;
    sourceUrlOverride?: string;
}): Promise<{
    slug: string;
    entryPath: string;
    indexPath: string;
    totalVaultEntries: number;
    thumbnails: {
        desktop?: string;
        mobile?: string;
    };
}>;
export declare function updateVaultMetadata(params: {
    slug: string;
    tags?: string[];
    remove_tags?: string[];
    vibe?: string;
    category?: string;
    subcategories?: string[];
    rating?: number;
    favorite?: boolean;
    notes?: string[];
}): Promise<{
    updated: boolean;
    slug: string;
    item: VaultIndexItem;
}>;
export declare function rebuildVaultIndex(): Promise<{
    totalEntries: number;
    skippedFiles: Array<{
        file: string;
        error: string;
    }>;
    indexPath: string;
}>;
export declare function deleteVaultEntry(slug: string): Promise<{
    deleted: boolean;
    slug: string;
    remaining: number;
}>;
export declare function saveVaultPreference(params: {
    id?: string;
    rule: string;
    categories: string[];
    area?: PreferenceArea;
    whenToApply: string;
    avoidWhen?: string;
    sourceExample?: string;
    confidence?: 'confirmed' | 'observed';
}): Promise<{
    saved: boolean;
    updatedExisting: boolean;
    preference: VaultPreference;
    totalPreferences: number;
    preferencesPath: string;
}>;
export declare function listVaultPreferences(params?: {
    category?: string;
    area?: PreferenceArea;
    includeGlobal?: boolean;
}): Promise<{
    totalPreferences: number;
    matchedCount: number;
    categoryFilter: string;
    applyPolicy: string;
    preferences: VaultPreference[];
}>;
export declare function deleteVaultPreference(id: string): Promise<{
    deleted: boolean;
    id: string;
    remaining: number;
}>;
export declare function listVaultCategories(): Promise<{
    totalVaultSites: number;
    populatedCategories: number;
    emptyCategories: string[];
    categories: {
        id: string;
        label: string;
        aliases: string[];
        nativeDesignCue: string;
        primaryCount: number;
        secondaryCount: number;
        totalMatches: number;
        slugs: string[];
    }[];
}>;
export declare function getVaultStats(): Promise<{
    vaultRoot: string;
    totalSites: number;
    totalPreferences: number;
    favoritesCount: number;
    modes: {
        dark: number;
        light: number;
        unknown: number;
    };
    capabilities: {
        withWebgl: number;
        withGsap: number;
        withLenis: number;
    };
    categories: {
        value: string;
        count: number;
    }[];
    topHeroPatterns: {
        value: string;
        count: number;
    }[];
    topDisplayFonts: {
        value: string;
        count: number;
    }[];
    topTags: {
        value: string;
        count: number;
    }[];
}>;
export declare function ingestCaptureDirToVault(params: {
    captureDir: string;
    slugOverride?: string;
    tags?: string[];
    vibe?: string;
    category?: string;
    subcategories?: string[];
    rating?: number;
    favorite?: boolean;
    notes?: string[];
}): Promise<{
    slug: string;
    entryPath: string;
    indexPath: string;
    totalVaultEntries: number;
    thumbnails: {
        desktop?: string;
        mobile?: string;
    };
}>;
export declare function searchVault(params: {
    query?: string;
    tags?: string[];
    category?: string;
    stack?: string;
    mode?: 'dark' | 'light';
    has_webgl?: boolean;
    has_gsap?: boolean;
    min_rating?: number;
    favorites_only?: boolean;
    detail?: 'summary' | 'full';
    limit?: number;
}): Promise<{
    totalVaultSites: number;
    matchedCount: number;
    results: (VaultEntry | null)[];
} | {
    totalVaultSites: number;
    matchedCount: number;
    results: VaultIndexItem[];
}>;
export declare function queryVaultPatterns(params: {
    category: 'heroes' | 'typography' | 'colors' | 'gradients' | 'spacing' | 'gsap-motion' | 'webgl-shaders' | 'micro-interactions' | 'stacks';
    mode?: 'dark' | 'light';
    site_category?: string;
    limit?: number;
}): Promise<{
    category: "heroes";
    patterns: {
        slug: string;
        url: string;
        mode: "unknown" | "light" | "dark";
        heroPattern: string;
        h1: {
            tag: string;
            fontFamily: string;
            fontSize: string;
            fontWeight: string;
            lineHeight: string;
            letterSpacing: string;
            sample: string;
        } | null;
        firstSection: {
            index: number;
            tag: string;
            id: string;
            rect: {
                x: number;
                y: number;
                width: number;
                height: number;
            };
            display: string;
            position: string;
            heading: string;
        };
        sectionCount: number;
        thumb: string | null;
    }[];
} | {
    category: "typography";
    patterns: {
        slug: string;
        displayFont: string | null;
        bodyFont: string | null;
        monoFont: string | null;
        licensedWarnings: string[];
        scale: {
            tag: string;
            fontFamily: string;
            fontSize: string;
            fontWeight: string;
            lineHeight: string;
            letterSpacing: string;
            sample: string;
        }[];
    }[];
} | {
    category: "colors";
    patterns: {
        slug: string;
        mode: "unknown" | "light" | "dark";
        pageBackground: string | null;
        pageText: string | null;
        topColors: {
            hex: string;
            oklch: string;
            roles: string[];
            count: number;
        }[];
    }[];
} | {
    category: "gradients";
    patterns: {
        slug: string;
        mode: "unknown" | "light" | "dark";
        gradients: {
            value: string;
            count: number;
        }[];
    }[];
} | {
    category: "spacing";
    patterns: {
        slug: string;
        spacingScale: {
            value: string;
            count: number;
        }[];
        radii: {
            value: string;
            count: number;
        }[];
        breakpoints: number[];
    }[];
} | {
    category: "gsap-motion";
    patterns: {
        slug: string;
        lenis: boolean | Record<string, unknown>;
        gsapPlugins: string[];
        easings: string[];
        durationsSec: number[];
        scrollTriggerConfigs: string[];
        cssEasings: {
            value: string;
            count: number;
        }[];
    }[];
} | {
    category: "webgl-shaders";
    patterns: {
        slug: string;
        engines: string[];
        customShaders: number;
        postProcessing: string[];
        materials: string[];
        uniformNames: string[];
        sceneSummary: {
            canvasSize: string;
            totalMeshes: number;
            totalTriangles: number;
            lightsCount: number;
            camera?: {
                type: string;
                fov?: number;
                position?: number[];
            };
        }[];
    }[];
} | {
    category: "micro-interactions";
    patterns: {
        slug: string;
        interactions: {
            selector: string;
            tag: string;
            text: string;
            cursor: string;
            transition: string;
            changes: Record<string, {
                before: string;
                after: string;
            }>;
        }[];
    }[];
} | {
    category: string;
    patterns: {
        slug: string;
        libraries: string[];
        frameworks: string[];
        scrollHeight: number;
        canvases: number;
        svgs: number;
    }[];
}>;
export declare function compareVaultEntries(slugs: string[]): Promise<{
    comparedCount: number;
    comparison: {
        slug: string;
        url: string;
        category: string;
        rating: number;
        mode: "unknown" | "light" | "dark";
        heroPattern: string;
        palette: {
            bg: string | null;
            text: string | null;
            contrastRatio: number | null;
            accent: string | null;
            gradientsCount: number;
        };
        typography: {
            display: string | null;
            body: string | null;
            h1Size: string | null;
            bodySize: string | null;
        };
        layout: {
            sections: number;
            scrollHeight: number;
            breakpoints: number[];
        };
        motion: {
            lenis: boolean;
            gsapPlugins: string[];
            interactionsCount: number;
        };
        webgl: {
            engines: string[];
            customShaders: number;
            postProcessing: string[];
        };
    }[];
}>;
export declare function composeBlueprintFromVault(params: {
    brief: string;
    category?: string;
    mode?: 'dark' | 'light';
    pick?: {
        tokensFrom?: string;
        heroFrom?: string;
        motionFrom?: string;
        webglFrom?: string;
    };
}): Promise<{
    emptyVault: boolean;
    message: string;
    brief?: undefined;
    targetCategory?: undefined;
    nativeDesignCue?: undefined;
    nativeCategoryMatchCount?: undefined;
    nativeCategorySlugs?: undefined;
    userTastePreferences?: undefined;
    categoryAdvice?: undefined;
    totalVaultSitesConsidered?: undefined;
    sourcesUsed?: undefined;
    starterThemeCss?: undefined;
    googleFontsUrl?: undefined;
    contrastAudit?: undefined;
    blueprint?: undefined;
    nextSteps?: undefined;
} | {
    brief: string;
    targetCategory: string;
    nativeDesignCue: string | null;
    nativeCategoryMatchCount: number;
    nativeCategorySlugs: string[];
    userTastePreferences: {
        matchedCount: number;
        policy: string;
        items: {
            id: string;
            area: PreferenceArea;
            rule: string;
            whenToApply: string;
            avoidWhen: string | undefined;
            categories: string[];
        }[];
    };
    categoryAdvice: string;
    totalVaultSitesConsidered: number;
    sourcesUsed: (string | undefined)[];
    starterThemeCss: string | null;
    googleFontsUrl: string | null;
    contrastAudit: Record<string, unknown> | null;
    blueprint: {
        designTokens: {
            fromSite: string;
            mode: "unknown" | "light" | "dark";
            pageBackground: string | null;
            pageText: string | null;
            topColors: {
                hex: string;
                oklch: string;
                roles: string[];
                count: number;
            }[];
            gradients: {
                value: string;
                count: number;
            }[];
            radii: {
                value: string;
                count: number;
            }[];
            spacingScale: {
                value: string;
                count: number;
            }[];
            typography: {
                displayFont: string | null;
                bodyFont: string | null;
                monoFont: string | null;
                licensedWarnings: string[];
                scale: {
                    tag: string;
                    fontFamily: string;
                    fontSize: string;
                    fontWeight: string;
                    lineHeight: string;
                    letterSpacing: string;
                    sample: string;
                }[];
            };
        } | null;
        layoutAndHero: {
            fromSite: string;
            heroPattern: string;
            breakpoints: number[];
            desktopThumb: string | null;
            sectionCadence: {
                tag: string;
                heightPx: number;
                display: string;
                headingSample: string;
            }[];
        } | null;
        motionAndMicroInteractions: {
            fromSite: string;
            lenis: Record<string, unknown> | null;
            gsapPlugins: string[];
            easings: string[];
            durationsSec: number[];
            scrollTriggerConfigs: string[];
            hoverMicroInteractions: {
                selector: string;
                tag: string;
                text: string;
                cursor: string;
                transition: string;
                changes: Record<string, {
                    before: string;
                    after: string;
                }>;
            }[];
        } | null;
        webglAndShaders: {
            fromSite: string;
            engines: string[];
            customShaderCount: number;
            postProcessingPasses: string[];
            materials: string[];
            uniformNames: string[];
            sceneSummary: {
                canvasSize: string;
                totalMeshes: number;
                totalTriangles: number;
                lightsCount: number;
                camera?: {
                    type: string;
                    fov?: number;
                    position?: number[];
                };
            }[];
        } | null;
    };
    nextSteps: string[];
    emptyVault?: undefined;
    message?: undefined;
}>;
