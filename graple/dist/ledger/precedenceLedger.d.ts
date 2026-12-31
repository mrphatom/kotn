import type { GrapleRule, RuleConflict } from '../types.js';
/**
 * Validates regex syntax and rejects obvious catastrophic-backtracking (ReDoS)
 * nested quantifier patterns before a rule can enter the ledger.
 */
export declare function validateRuleRegex(pattern: string, flags?: string): void;
export declare const SEED_RULES: GrapleRule[];
export declare function loadRules(): Promise<GrapleRule[]>;
export declare function saveRules(rules: GrapleRule[]): Promise<void>;
export declare function loadConflicts(): Promise<RuleConflict[]>;
export declare function saveConflicts(conflicts: RuleConflict[]): Promise<void>;
export declare function initLedger(): Promise<{
    totalRules: number;
    seeded: boolean;
    refreshed: number;
}>;
/**
 * Deterministic Precedence Resolver:
 * 1. Web-searched rules ALWAYS land in 'staging' first until calibrated.
 * 2. Empirical human-corpus contradiction demotes 'hard-block' -> 'contextual' unconditionally (even on equal/higher origin).
 * 3. Higher origin rank (empirical > motion-assertion > skill > web) wins severity conflicts, updates detector, and can promote staging -> active.
 * 4. Duplicate rules merge sources & scopes cleanly instead of silently overwriting.
 */
export declare function upsertRuleWithPrecedence(incoming: GrapleRule, options?: {
    humanCleanEvidence?: string[];
    bypassStagingForWeb?: boolean;
}): Promise<{
    rule: GrapleRule;
    conflict?: RuleConflict;
}>;
export declare function getActiveRules(scope?: string): Promise<GrapleRule[]>;
export declare function promoteStagedRule(ruleId: string): Promise<GrapleRule>;
