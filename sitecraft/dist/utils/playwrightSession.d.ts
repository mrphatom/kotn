export declare function openPlaywrightSession(params: {
    url: string;
    viewport_width?: number;
    viewport_height?: number;
    cdp_url?: string;
    headless?: boolean;
    out_dir?: string;
}): Promise<{
    sessionId: string;
    url: string;
    title: string;
    outDir: string;
    initialScreenshot: string;
    consoleErrorsCount: number;
    failedRequestsCount: number;
}>;
export interface PlaywrightStep {
    action: 'goto' | 'click' | 'hover' | 'fill' | 'select' | 'press' | 'mouse_move' | 'wheel' | 'scroll' | 'set_viewport' | 'emulate_media' | 'wait' | 'wait_for_selector' | 'screenshot' | 'evaluate' | 'inspect_webgl' | 'sample_raf' | 'get_console';
    url?: string;
    selector?: string;
    text?: string;
    key?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    color_scheme?: 'light' | 'dark' | 'no-preference';
    reduced_motion?: 'reduce' | 'no-preference';
    delta_y?: number;
    ms?: number;
    script?: string;
    full_page?: boolean;
}
export declare function execPlaywrightSteps(sessionId: string, steps: PlaywrightStep[]): Promise<{
    sessionId: string;
    url: string;
    consoleErrors: string[];
    failedRequests: string[];
    results: Record<string, unknown>[];
}>;
export declare function closePlaywrightSession(sessionId: string): Promise<{
    closed: boolean;
    error: string;
    sessionId?: undefined;
    outDir?: undefined;
    consoleErrors?: undefined;
    failedRequests?: undefined;
} | {
    closed: boolean;
    sessionId: string;
    outDir: string;
    consoleErrors: string[];
    failedRequests: string[];
    error?: undefined;
}>;
