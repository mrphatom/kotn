import type { LiftScore, MotifScore, SlopFeatureVector } from '../types.js';
export declare function computeContrastiveLift(slop: SlopFeatureVector[], human: SlopFeatureVector[], scope?: string): LiftScore[];
/**
 * Mines high-lift 2-feature co-occurrence motifs (combos that separate AI slop
 * from human winners far more cleanly than single CSS properties).
 */
export declare function mineCooccurrenceMotifs(slop: SlopFeatureVector[], human: SlopFeatureVector[], options?: {
    scope?: string;
    minLift?: number;
    minSlopCount?: number;
}): MotifScore[];
