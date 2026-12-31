import type { AssetRecommendation } from '../types.js';
export declare function listAllFreeLibraries(): AssetRecommendation[];
export declare function routeAssetPlan(params: {
    needsWebgl?: boolean;
    needsScrollMotion?: boolean;
    licensedWarnings?: string[];
    displayFont?: string;
    bodyFont?: string;
}): {
    openSource: AssetRecommendation[];
    extractedMath: AssetRecommendation[];
    lockedReferenceWarnings: AssetRecommendation[];
};
