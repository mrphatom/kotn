export declare function manageIcons(params: {
    action: 'detect' | 'find_library' | 'find_icons' | 'install';
    manifestContent?: string;
    query?: string;
    libraryId?: string;
    names?: string[];
    format?: 'svg' | 'react';
    targetDir?: string;
}): Promise<{
    detected: {
        id: string;
        name: string;
        npm: string;
    }[];
    recommendation: string;
    query?: undefined;
    libraries?: undefined;
    libraryId?: undefined;
    prefix?: undefined;
    total?: undefined;
    icons?: undefined;
    format?: undefined;
    installedCount?: undefined;
    installed?: undefined;
} | {
    query: string | undefined;
    libraries: {
        score: number;
        id: string;
        name: string;
        style: string;
        npm: string;
        iconifyPrefix: string;
    }[];
    detected?: undefined;
    recommendation?: undefined;
    libraryId?: undefined;
    prefix?: undefined;
    total?: undefined;
    icons?: undefined;
    format?: undefined;
    installedCount?: undefined;
    installed?: undefined;
} | {
    libraryId: string;
    prefix: string;
    query: string | undefined;
    total: number;
    icons: {
        fullName: string;
        name: string;
        svgUrl: string;
    }[];
    detected?: undefined;
    recommendation?: undefined;
    libraries?: undefined;
    format?: undefined;
    installedCount?: undefined;
    installed?: undefined;
} | {
    libraryId: string;
    format: "svg" | "react";
    installedCount: number;
    installed: {
        name: string;
        filePath?: string;
        code: string;
    }[];
    detected?: undefined;
    recommendation?: undefined;
    query?: undefined;
    libraries?: undefined;
    prefix?: undefined;
    total?: undefined;
    icons?: undefined;
}>;
export declare function manageTeamRules(params: {
    action: 'get' | 'propose' | 'set';
    markdown?: string;
    rule?: string;
    why?: string;
    where?: string;
    filePath?: string;
    replaceExisting?: boolean;
}): Promise<{
    filePath: string;
    exists: boolean;
    markdown: string;
    status?: undefined;
    draftMarkdown?: undefined;
    nextStep?: undefined;
    bytes?: undefined;
} | {
    status: string;
    draftMarkdown: string;
    nextStep: string;
    filePath?: undefined;
    exists?: undefined;
    markdown?: undefined;
    bytes?: undefined;
} | {
    status: string;
    filePath: string;
    bytes: number;
    exists?: undefined;
    markdown?: undefined;
    draftMarkdown?: undefined;
    nextStep?: undefined;
}>;
export declare function manageFeatureMap(params: {
    action: 'init' | 'read' | 'upsert' | 'remove';
    projectDir?: string;
    product?: string;
    feature?: string;
    flow?: string;
    files?: string[];
}): Promise<{
    product: string;
    updatedAt: string;
    features: Record<string, {
        flow: string;
        files: string[];
    }>;
    mapPath: string;
} | {
    product: string;
    updatedAt: string;
    features: Record<string, {
        flow: string;
        files: string[];
    }>;
    mapPath: string;
    saved: boolean;
}>;
export declare function makeStudioAsset(params: {
    format: 'slides' | 'sales-page' | 'social-image';
    company: string;
    offer: string;
    headline?: string;
    website?: string;
    ctaLabel?: string;
    ctaUrl?: string;
    proof?: string[];
    designSystemId?: string;
    outDir?: string;
}): Promise<{
    pdfPath?: string | undefined;
    format: "slides" | "sales-page" | "social-image";
    designSystem: string;
    htmlPath: string;
    pngPath: string;
}>;
export declare function searchSitecraftTools(task: string, limit?: number): {
    task: string;
    totalIndexedTools: number;
    matches: {
        name: string;
        summary: string;
        score: number;
    }[];
};
