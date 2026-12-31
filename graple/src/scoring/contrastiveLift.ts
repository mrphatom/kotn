import type { LiftScore, MotifScore, SlopFeatureVector } from '../types.js';

const EPSILON = 0.02;

/**
 * Computes P(feature | slop) / max(epsilon, P(feature | human)).
 * Prevents banning normal web CSS (like Inter or dark-mode) that great human sites also use.
 */
function matchesScope(item: SlopFeatureVector & { subcategories?: string[] }, scope: string): boolean {
  if (scope === 'global') return true;
  return item.category === scope || Boolean(item.subcategories?.includes(scope));
}

export function computeContrastiveLift(
  slop: SlopFeatureVector[],
  human: SlopFeatureVector[],
  scope = 'global'
): LiftScore[] {
  const sSet = slop.filter((x) => matchesScope(x, scope));
  const rawHuman = human.filter((x) => matchesScope(x, scope));
  const hSet = rawHuman.length > 0 ? rawHuman : human;
  if (sSet.length === 0) return [];

  const allFeatures = new Set<string>();
  for (const x of sSet) for (const f of x.features) allFeatures.add(f);
  for (const x of hSet) for (const f of x.features) allFeatures.add(f);

  const scores: LiftScore[] = [];
  for (const feature of allFeatures) {
    const slopCount = sSet.filter((x) => x.features.includes(feature)).length;
    const humanCount = hSet.filter((x) => x.features.includes(feature)).length;
    const slopRate = slopCount / sSet.length;
    const humanRate = hSet.length > 0 ? humanCount / hSet.length : 0;
    const lift = Number((slopRate / Math.max(EPSILON, humanRate)).toFixed(3));
    const confidence: LiftScore['confidence'] =
      rawHuman.length === 0
        ? 'low'
        : sSet.length >= 15 && hSet.length >= 15
          ? 'high'
          : sSet.length >= 5 && hSet.length >= 5
            ? 'medium'
            : 'low';

    scores.push({
      feature,
      scope,
      slopRate: Number(slopRate.toFixed(3)),
      humanRate: Number(humanRate.toFixed(3)),
      lift,
      slopCount,
      humanCount,
      confidence,
    });
  }

  return scores.sort((a, b) => b.lift - a.lift || b.slopRate - a.slopRate);
}

/**
 * Mines high-lift 2-feature co-occurrence motifs (combos that separate AI slop
 * from human winners far more cleanly than single CSS properties).
 */
export function mineCooccurrenceMotifs(
  slop: SlopFeatureVector[],
  human: SlopFeatureVector[],
  options?: { scope?: string; minLift?: number; minSlopCount?: number }
): MotifScore[] {
  const scope = options?.scope || 'global';
  const minLift = options?.minLift ?? 2.5;
  const minSlopCount = options?.minSlopCount ?? 2;

  const sSet = slop.filter((x) => matchesScope(x, scope));
  const rawHuman = human.filter((x) => matchesScope(x, scope));
  const hSet = rawHuman.length > 0 ? rawHuman : human;
  if (sSet.length === 0) return [];

  const pairCounts = new Map<string, number>();
  for (const item of sSet) {
    const uniq = Array.from(new Set(item.features)).sort();
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) {
        const key = `${uniq[i]}\0${uniq[j]}`;
        pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
      }
    }
  }

  const motifs: MotifScore[] = [];
  for (const [key, slopCount] of pairCounts.entries()) {
    if (slopCount < minSlopCount) continue;
    const [a, b] = key.split('\0');
    const humanCount = hSet.filter((x) => x.features.includes(a) && x.features.includes(b)).length;
    const slopRate = slopCount / sSet.length;
    const humanRate = hSet.length > 0 ? humanCount / hSet.length : 0;
    const lift = Number((slopRate / Math.max(EPSILON, humanRate)).toFixed(3));
    if (lift >= minLift) {
      motifs.push({
        features: [a, b],
        scope,
        slopRate: Number(slopRate.toFixed(3)),
        humanRate: Number(humanRate.toFixed(3)),
        lift,
        slopCount,
        humanCount,
      });
    }
  }

  return motifs.sort((a, b) => b.lift - a.lift || b.slopCount - a.slopCount);
}
