export interface CraftEffectPattern {
    id: string;
    name: string;
    category: 'scroll' | 'cursor' | 'shader' | 'transition' | 'typography' | 'interaction' | 'layout';
    source: string;
    whenToUse: string;
    implementationHint: string;
    compositorSafe: boolean;
}
export interface CraftDesignPrinciple {
    id: string;
    rule: string;
    verticals: string[];
    source: string;
    antiSlopBefore: string;
    craftAfter: string;
}
/**
 * Distilled from user-supplied motion/UI training videos:
 * - @SMARTDUKE_TECHNOLOGIES ("10 website effects that don't feel like AI slop")
 * - @ARSHAN.ADILI ("10 website effects AI won't add unless you ASK (Part 3)")
 */
export declare const CRAFT_EFFECT_PATTERNS: CraftEffectPattern[];
/**
 * Distilled structural & anti-slop redesign principles from user-supplied videos:
 * - @DXASAD.DESIGN (Real-Estate landing page craft)
 * - @NIKI.AROCA (Dashboard anti-slop redesign)
 * - @YATESVIDS (E-commerce anti-slop redesign)
 * - @ZEEUIUX (Telemetry dashboard 5-rule transformation)
 */
export declare const CRAFT_DESIGN_PRINCIPLES: CraftDesignPrinciple[];
export declare function selectEffectsForCategory(category: string, limit?: number): CraftEffectPattern[];
export declare function selectPrinciplesForCategory(category: string): CraftDesignPrinciple[];
