import type { RuleConflict } from '../types.js';
export declare function ingestSkillIntoLedger(params: {
    skillName: string;
    skillPath: string;
    origin?: 'skill' | 'web';
}): Promise<{
    skillName: string;
    filesRead: string[];
    rulesAddedOrMerged: string[];
    conflicts: RuleConflict[];
    extractedHighlights: string[];
}>;
