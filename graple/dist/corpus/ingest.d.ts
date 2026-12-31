import type { SlopFeatureVector } from '../types.js';
/**
 * Extracts discrete boolean design/structure signals from raw HTML/CSS/JS text
 * OR from a SiteCraft Vault entry JSON so human and slop sites live in the exact
 * same feature space for contrastive lift scoring.
 */
export declare function extractFeaturesFromCode(code: string): string[];
export declare function extractFeaturesFromVaultEntry(entry: Record<string, any>): SlopFeatureVector;
export declare function saveSlopEntry(vector: Omit<SlopFeatureVector, 'source' | 'slug'> & {
    slug?: string;
}): Promise<{
    slug: string;
    filePath: string;
}>;
export declare function loadSlopCorpus(): Promise<SlopFeatureVector[]>;
export declare function loadHumanCorpusFromSiteCraft(): Promise<SlopFeatureVector[]>;
/**
 * Curated candidate list of classic AI-slop generator footprints / patterns
 * for user-approved batch review before live Playwright ingestion.
 */
export declare const SLOP_CANDIDATE_PATTERNS: string[];
