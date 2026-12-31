export declare function parseHex(hex: string): [number, number, number] | null;
export declare function rgbToHex(r: number, g: number, b: number): string;
export declare function hslToHex(h: number, s: number, l: number): string;
export declare function oklabToHex(L: number, a: number, b: number): string;
export declare function oklchToHex(L: number, C: number, H: number): string;
export declare function parseAnyCssColorToHex(raw: string): string | null;
export declare function hexToOklch(hex: string): {
    l: number;
    c: number;
    h: number;
    css: string;
};
export declare function relativeLuminance(rgb: [number, number, number]): number;
export declare function wcagContrast(hexA: string, hexB: string): number;
export declare function googleFontsLinkFor(fonts: {
    display: string;
    body: string;
    mono: string;
}): string;
export declare function escapeHtml(str: string): string;
export interface DesignSystemSpec {
    id: string;
    name: string;
    vibe: string;
    tags: string[];
    mode: 'light' | 'dark' | 'dual';
    fonts: {
        display: string;
        body: string;
        mono: string;
    };
    radius: {
        sm: string;
        md: string;
        lg: string;
        pill: string;
    };
    density: 'compact' | 'comfortable' | 'editorial';
    iconLibrary: string;
    palette: {
        bg: string;
        surface: string;
        surfaceRaised: string;
        ink: string;
        inkMuted: string;
        accent: string;
        accentInk: string;
        border: string;
        danger: string;
        success: string;
    };
}
export declare const DESIGN_SYSTEM_CATALOG: DesignSystemSpec[];
export declare function findDesignSystems(query: string, brief?: string): {
    id: string;
    name: string;
    vibe: string;
    mode: "light" | "dark" | "dual";
    score: number;
    fonts: {
        display: string;
        body: string;
        mono: string;
    };
    radius: {
        sm: string;
        md: string;
        lg: string;
        pill: string;
    };
    accentHex: string;
    accentOklch: string;
    bgHex: string;
    inkHex: string;
    inkOnBgContrast: number;
    accentInkContrast: number;
}[];
export declare function buildOklchTokenSheet(spec: DesignSystemSpec): {
    spec: DesignSystemSpec;
    googleFontsUrl: string;
    oklchTokens: {
        token: string;
        hex: string;
        oklch: string;
    }[];
    cssVars: string;
    contrastAudit: {
        inkOnBg: {
            ratio: number;
            passAA: boolean;
        };
        inkMutedOnBg: {
            ratio: number;
            passAA: boolean;
        };
        accentInkOnAccent: {
            ratio: number;
            passAA: boolean;
        };
    };
};
/**
 * Extracts OKLCH tokens from a live URL OR raw CSS supporting #hex, rgb/rgba, hsl/hsla, and oklch().
 * Infers semantic roles from CSS property & custom property names (--bg, --fg, --accent, background, color).
 */
export declare function extractOklchTokensFromUrlOrCss(params: {
    url?: string;
    css?: string;
    name?: string;
}): Promise<{
    name: string;
    isFlatBrand: boolean;
    recommendation: string;
    fonts: {
        display: string;
        body: string;
    };
    radii: string[];
    semanticTokens: {
        bg: {
            hex: string;
            oklch: string;
        };
        ink: {
            hex: string;
            oklch: string;
            contrastOnBg: number;
        };
        accent: {
            hex: string;
            oklch: string;
        };
    };
    paletteOklch: {
        oklch: string;
        lightness: number;
        chroma: number;
        hue: number;
        hex: string;
        roles: string[];
        count: number;
    }[];
    cssVariables: Record<string, string>;
}>;
export declare function createCustomDesignProject(params: {
    prompt: string;
    url?: string;
    brandCss?: string;
    accentHex?: string;
    baseDesignSystemId?: string;
    corners?: 'sharp' | 'balanced' | 'rounded';
    platform?: string;
}): Promise<{
    spec: DesignSystemSpec;
    googleFontsUrl: string;
    oklchTokens: {
        token: string;
        hex: string;
        oklch: string;
    }[];
    cssVars: string;
    contrastAudit: {
        inkOnBg: {
            ratio: number;
            passAA: boolean;
        };
        inkMutedOnBg: {
            ratio: number;
            passAA: boolean;
        };
        accentInkOnAccent: {
            ratio: number;
            passAA: boolean;
        };
    };
    projectId: string;
    status: string;
}>;
export declare function getOrUpdateDesignConfig(params: {
    action: 'get' | 'set';
    projectId: string;
    overrides?: Partial<DesignSystemSpec>;
}): Promise<{
    spec: DesignSystemSpec;
    googleFontsUrl: string;
    oklchTokens: {
        token: string;
        hex: string;
        oklch: string;
    }[];
    cssVars: string;
    contrastAudit: {
        inkOnBg: {
            ratio: number;
            passAA: boolean;
        };
        inkMutedOnBg: {
            ratio: number;
            passAA: boolean;
        };
        accentInkOnAccent: {
            ratio: number;
            passAA: boolean;
        };
    };
}>;
export declare function getDesignSystemKit(params: {
    id: string;
    target: 'react' | 'html' | 'tailwind-v4' | 'css';
}): Promise<{
    reactPrimitives?: string | undefined;
    htmlStarter?: string | undefined;
    id: string;
    name: string;
    target: "html" | "css" | "react" | "tailwind-v4";
    googleFontsUrl: string;
    contrastAudit: {
        inkOnBg: {
            ratio: number;
            passAA: boolean;
        };
        inkMutedOnBg: {
            ratio: number;
            passAA: boolean;
        };
        accentInkOnAccent: {
            ratio: number;
            passAA: boolean;
        };
    };
    cssVariables: string;
    tailwindV4Theme: string;
}>;
export declare function previewDesignSystem(id: string): Promise<{
    id: string;
    name: string;
    htmlPath: string;
    pngPath: string;
    contrastAudit: {
        inkOnBg: {
            ratio: number;
            passAA: boolean;
        };
        inkMutedOnBg: {
            ratio: number;
            passAA: boolean;
        };
        accentInkOnAccent: {
            ratio: number;
            passAA: boolean;
        };
    };
}>;
