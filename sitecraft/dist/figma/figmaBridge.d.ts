export declare function parseFigmaUrl(input: string): {
    fileKey: string;
    nodeId?: string;
};
export declare function inspectFigmaFile(params: {
    url_or_key: string;
    node_id?: string;
    token?: string;
    depth?: number;
}): Promise<{
    source: string;
    fileKey: string;
    nodeId: string | null;
    name: {} | null;
    lastModified: {} | null;
    frames: {
        id: string;
        name: string;
        width?: number;
        height?: number;
    }[];
    paletteOklch: {
        hex: string;
        oklch: string;
    }[];
    typographyObserved: string[];
    connected?: undefined;
    authHint?: undefined;
    error?: undefined;
    offlineAlternative?: undefined;
    data?: undefined;
} | {
    connected: boolean;
    fileKey: string;
    nodeId: string | null;
    authHint: string;
    error: string | undefined;
    offlineAlternative: string;
    source?: undefined;
    name?: undefined;
    lastModified?: undefined;
    frames?: undefined;
    paletteOklch?: undefined;
    typographyObserved?: undefined;
    data?: undefined;
} | {
    source: string;
    fileKey: string;
    nodeId: string | null;
    data: unknown;
    name?: undefined;
    lastModified?: undefined;
    frames?: undefined;
    paletteOklch?: undefined;
    typographyObserved?: undefined;
    connected?: undefined;
    authHint?: undefined;
    error?: undefined;
    offlineAlternative?: undefined;
}>;
export declare function exportFigmaTokens(params: {
    vault_slug?: string;
    design_system_id?: string;
    out_path?: string;
}): Promise<{
    source: string;
    tokensJsonPath: string;
    googleFontsUrl: string;
    contrastAudit: {
        inkOnBg: {
            ratio: number;
            passAA: boolean;
        };
        accentInkOnAccent: {
            ratio: number;
            passAA: boolean;
        };
    };
    howToImport: string;
    figmaTokens: {
        $metadata: {
            tokenSetOrder: string[];
            generator: string;
            source: string;
        };
        global: {
            color: {
                bg: {
                    $value: string;
                    $type: string;
                    $description: string;
                };
                surface: {
                    $value: string;
                    $type: string;
                    $description: string;
                };
                ink: {
                    $value: string;
                    $type: string;
                    $description: string;
                };
                'ink-muted': {
                    $value: string;
                    $type: string;
                    $description: string;
                };
                accent: {
                    $value: string;
                    $type: string;
                    $description: string;
                };
                'accent-ink': {
                    $value: string;
                    $type: string;
                    $description: string;
                };
                border: {
                    $value: string;
                    $type: string;
                    $description: string;
                };
            };
            fontFamily: {
                display: {
                    $value: string;
                    $type: string;
                };
                body: {
                    $value: string;
                    $type: string;
                };
                mono: {
                    $value: string;
                    $type: string;
                };
            };
            borderRadius: {
                sm: {
                    $value: string;
                    $type: string;
                };
                md: {
                    $value: string;
                    $type: string;
                };
                lg: {
                    $value: string;
                    $type: string;
                };
            };
            spacing: {
                [k: string]: {
                    $value: string;
                    $type: string;
                };
            };
        };
    };
}>;
export declare function iterateFigmaDirections(params: {
    brand: string;
    headline: string;
    subhead: string;
    cta?: string;
    vault_slugs?: string[];
    out_dir?: string;
}): Promise<{
    brand: string;
    outDir: string;
    comparisonBoardPng: string;
    comparisonBoardHtml: string;
    artboards: {
        id: string;
        label: string;
        svgPath: string;
        palette: {
            bg: string;
            ink: string;
            accent: string;
        };
        fonts: {
            display: string;
            body: string;
        };
    }[];
    nextStep: string;
}>;
export declare function manageFigmaComments(params: {
    action: 'list' | 'post';
    url_or_key: string;
    message?: string;
    node_id?: string;
    token?: string;
}): Promise<any>;
