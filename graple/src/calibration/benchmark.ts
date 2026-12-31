import { loadRules } from '../ledger/precedenceLedger.js';
import type { CalibrationReport, GrapleRule, SlopFeatureVector } from '../types.js';

function ruleMatchesVector(rule: GrapleRule, vec: SlopFeatureVector): boolean {
  if (rule.detector.kind !== 'motif') return false;
  const allOf = rule.detector.spec.allOf || [];
  if (allOf.length === 0) return false;
  return allOf.every((feat) => vec.features.includes(feat));
}

/**
 * Evaluates active motif rules against a frozen set of known slop vs. human vectors.
 * Target: >= 0.85 true positive rate and <= 0.10 false positive rate.
 */
export async function runCalibrationBenchmark(params: {
  slop: SlopFeatureVector[];
  human: SlopFeatureVector[];
  minTpr?: number;
  maxFpr?: number;
}): Promise<CalibrationReport> {
  const minTpr = params.minTpr ?? 0.85;
  const maxFpr = params.maxFpr ?? 0.1;
  const rules = (await loadRules()).filter((r) => r.status === 'active' && r.detector.kind === 'motif');

  const slopTotal = params.slop.length;
  const humanTotal = params.human.length;

  let slopCaught = 0;
  for (const s of params.slop) {
    if (rules.some((r) => ruleMatchesVector(r, s))) slopCaught++;
  }

  let humanFalsePositives = 0;
  for (const h of params.human) {
    if (rules.some((r) => ruleMatchesVector(r, h))) humanFalsePositives++;
  }

  const perRule = rules.map((r) => {
    const slopHits = params.slop.filter((s) => ruleMatchesVector(r, s)).length;
    const humanHits = params.human.filter((h) => ruleMatchesVector(r, h)).length;
    const precision = slopHits + humanHits > 0 ? Number((slopHits / (slopHits + humanHits)).toFixed(3)) : 0;
    return { ruleId: r.id, slopHits, humanHits, precision };
  });

  const truePositiveRate = slopTotal > 0 ? Number((slopCaught / slopTotal).toFixed(3)) : 0;
  const falsePositiveRate = humanTotal > 0 ? Number((humanFalsePositives / humanTotal).toFixed(3)) : 0;
  const passed = slopTotal > 0 && truePositiveRate >= minTpr && falsePositiveRate <= maxFpr;

  return {
    timestamp: new Date().toISOString(),
    slopTotal,
    humanTotal,
    slopCaught,
    humanFalsePositives,
    truePositiveRate,
    falsePositiveRate,
    perRule,
    passed,
  };
}
