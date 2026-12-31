import type { Page } from 'playwright';
import type { AnimationReport, ScrollCouplingCurve, ScrollCouplingSample, WebGLReport } from '../types.js';
export declare function parseTransformMatrix(raw: string): {
    translateY: number;
    scaleX: number;
    scaleY: number;
};
export declare function classifyScrollCoupling(input: {
    selector: string;
    tag: string;
    ancestorOverflowHidden: boolean;
    hasStickyAncestor: boolean;
    isFixed?: boolean;
    samples: ScrollCouplingSample[];
}): ScrollCouplingCurve;
export declare function extractWebGL(page: Page): Promise<WebGLReport>;
export declare function extractAnimationsAndProbeScroll(page: Page, motionFramesDir: string, scrollSteps?: number, doScrollProbe?: boolean): Promise<{
    animations: AnimationReport;
    motionFrames: string[];
}>;
