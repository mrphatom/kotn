export declare function scrapeUrl(params: {
    url: string;
    format?: 'markdown' | 'html' | 'json';
    render?: boolean;
    main_content_only?: boolean;
    include_metadata?: boolean;
    bypass_cache?: boolean;
}): Promise<{
    content: string | {
        title: string;
        description: string;
        canonical: string;
        markdown: string;
    };
    wordCount: number;
    fromCache: boolean;
    metadata?: {
        title: string;
        description: string;
        canonical: string;
    } | undefined;
    url: string;
    format: "html" | "markdown" | "json";
} | {
    fromCache: boolean;
}>;
export declare function batchScrape(params: {
    urls: string[];
    batch_size?: number;
    format?: 'markdown' | 'html' | 'json';
}): Promise<{
    total: number;
    succeeded: number;
    results: {
        url: string;
        ok: boolean;
        data?: unknown;
        error?: string;
    }[];
}>;
export declare function crawlSite(params: {
    url: string;
    max_pages?: number;
}): Promise<{
    origin: string;
    discoveredUrls: number;
    crawledCount: number;
    pages: {
        url: string;
        ok: boolean;
        error: string | undefined;
        metadata: unknown;
        wordCount: number | undefined;
        excerpt: string;
    }[];
}>;
export declare function analyzeHtml(params: {
    url: string;
    check_seo?: boolean;
    check_accessibility?: boolean;
    check_semantic?: boolean;
    detect_frameworks?: boolean;
}): Promise<{
    url: string;
    seo: {
        title: string | null;
        titleLength: number;
        metaDescription: string | null;
        canonical: string | null;
        robots: string | null;
        lang: string | null;
        h1Count: number;
        h1Text: string[];
        hasViewport: boolean;
        hasOpenGraph: boolean;
        jsonLdCount: number;
    } | undefined;
    accessibility: {
        imagesTotal: number;
        imagesMissingAlt: number;
        decorativeImages: number;
        unlabeledFormControls: number;
        hasMainLandmark: boolean;
        hasNavLandmark: boolean;
        hasSkipLink: boolean;
        buttonsWithoutLabel: number;
    } | undefined;
    semantic: {
        header: number;
        nav: number;
        main: number;
        section: number;
        article: number;
        footer: number;
        divs: number;
    } | undefined;
    frameworks: string[];
}>;
export declare function analyzeJavascript(params: {
    url: string;
    detect_libraries?: boolean;
    analyze_bundles?: boolean;
    max_bundle_size_kb?: number;
}): Promise<{
    url: string;
    totalExternalBundles: number;
    inlineScriptTags: number;
    totalJsSizeKb: number;
    detectedLibraries: string[];
    bundles: {
        url: string;
        sizeKb: number;
        oversized: boolean;
        librariesHit: string[];
    }[];
}>;
export declare function analyzeCss(params: {
    url: string;
    include_selectors?: boolean;
    max_selectors?: number;
}): Promise<{
    stylesheetCount: number;
    ruleCount: number;
    mediaQueries: string[];
    customProps: Record<string, string>;
    selectors: string[];
    url: string;
    coverage: {
        totalBytes: number;
        usedBytes: number;
        usedPercent: number;
    };
}>;
export declare function extractStructuredData(params: {
    url: string;
    include_jsonld?: boolean;
    include_opengraph?: boolean;
    include_twitter_cards?: boolean;
    include_microdata?: boolean;
}): Promise<{
    url: string;
    jsonLd: unknown[];
    openGraph: Record<string, string>;
    twitterCards: Record<string, string>;
    microdata: {
        type: string;
        props: Record<string, string>;
    }[];
}>;
export declare function extractContacts(params: {
    url: string;
    extract_emails?: boolean;
    extract_phones?: boolean;
    extract_addresses?: boolean;
}): Promise<{
    url: string;
    emails: string[];
    phones: string[];
    addresses: string[];
}>;
export declare function extractSocials(params: {
    url: string;
    platforms?: string[];
}): Promise<{
    url: string;
    socials: Record<string, string[]>;
}>;
export declare function searchWeb(params: {
    query: string;
    limit?: number;
    lang?: string;
}): Promise<{
    warning?: string | undefined;
    query: string;
    engine: string;
    results: {
        rank: number;
        title: string;
        url: string;
        snippet: string;
    }[];
}>;
export declare function searchDeep(params: {
    query: string;
    max_results?: number;
    detail?: 'summary' | 'full';
}): Promise<{
    query: string;
    engine: string;
    results: {
        scrapedOk: boolean;
        content: string;
        rank: number;
        title: string;
        url: string;
        snippet: string;
    }[];
}>;
