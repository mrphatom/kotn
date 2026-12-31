import type { CalibrationReport, SlopFeatureVector } from '../types.js';
/**
 * Evaluates active motif rules against a frozen set of known slop vs. human vectors.
 * Target: >= 0.85 true positive rate and <= 0.10 false positive rate.
 */
export declare function runCalibrationBenchmark(params: {
    slop: SlopFeatureVector[];
    human: SlopFeatureVector[];
    minTpr?: number;
    maxFpr?: number;
}): Promise<CalibrationReport>;
