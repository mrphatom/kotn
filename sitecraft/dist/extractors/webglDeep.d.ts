import type { Page } from 'playwright';
import type { WebGLReport } from '../types.js';
export interface DeepWebGLResult extends WebGLReport {
    canvasFrames: string[];
    enginesDetected: string[];
    gltfPath?: string;
    gpuStats: {
        totalFboPasses: number;
        totalInstancedDraws: number;
        maxInstanceCount: number;
        totalUploadedBufferKb: number;
        gpuTexturesCount: number;
    };
}
export declare function extractDeepWebGL(page: Page, outDir: string, opts?: {
    captureFrames?: boolean;
    maxMeshes?: number;
    exportGltf?: boolean;
}): Promise<DeepWebGLResult>;
