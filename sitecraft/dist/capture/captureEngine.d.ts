import type { CaptureOptions, FullCaptureResult } from '../types.js';
export interface ExtendedCaptureOptions extends CaptureOptions {
    includeDarkMode?: boolean;
    includePageTransitions?: boolean;
    includeVideoFrames?: boolean;
    includeOcr?: boolean;
    maxChars?: number;
    cdpUrl?: string;
}
export declare function runCapture(opts: ExtendedCaptureOptions): Promise<FullCaptureResult & {
    jobId: string;
    gltfPath?: string;
}>;
