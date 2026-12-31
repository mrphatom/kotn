import type { AuditIssue } from '../types.js';
export declare const CHROMIUM_WEBGL_ARGS: string[];
export interface LiveVerifyResult {
    url: string;
    passed: boolean;
    bypassed?: boolean;
    mode?: string;
    hardBlockCount: number;
    warnCount: number;
    findings: AuditIssue[];
    desktop: {
        viewport: string;
        overflowX: boolean;
        scrollWidth: number;
        scrollHeight: number;
        sections: number;
        canvasCount: number;
        webglReady: boolean;
        brokenImages: string[];
        fontsLoaded: string[];
        distinctFontFamiliesCount: number;
        hasOgImage: boolean;
        hasMetaDescription: boolean;
        h1FontSizePx: number | null;
        h1FontFamily: string | null;
        h1IsGradientClipped: boolean;
        h1HasMixedItalicOrSerifChild: boolean;
        stickyBrokenAncestors: string[];
        thinSmallTextCount: number;
        blurBlobCount: number;
        nestedCardCount: number;
        wrappedButtonCount: number;
        lowContrastCount: number;
        preloaderBlocking: boolean;
        heroCtaMisaligned: boolean;
        flatTypeHierarchy: boolean;
        skippedHeadingCount: number;
        longLineParagraphCount: number;
        crampedPaddingCount: number;
    };
    mobile: {
        viewport: string;
        overflowX: boolean;
        scrollWidth: number;
        h1AboveFold: boolean;
        primaryCtaAboveFold: boolean;
        smallTouchTargetCount: number;
    };
    scrollMotion: {
        actualMaxScrollY: number;
        elementsMutatedOnScroll: number;
        nonCompositedScrollShifts: number;
        sampleSelectors: string[];
    };
    reducedMotionOk: boolean;
    failedRequests: string[];
    errors: string[];
}
export declare function verifyPageLive(params: {
    url: string;
    waitMs?: number;
    ignoreMode?: boolean;
}): Promise<LiveVerifyResult>;
