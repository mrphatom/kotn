export declare const GRAPLE_LESSONS_PATH: string;
export type LessonArea = 'color' | 'typography' | 'layout' | 'spacing' | 'motion' | 'gsap-lenis' | 'webgl-3d' | 'micro-interaction' | 'copy' | 'assets' | 'general';
export interface LearnedLesson {
    id: string;
    lesson: string;
    mistake?: string;
    fix: string;
    area: LessonArea;
    scopes: string[];
    origin: 'user-correction' | 'self-audit' | 'taste-feedback';
    timesReinforced: number;
    promotedToRuleId?: string;
    createdAt: string;
    updatedAt: string;
}
export declare function loadLessons(): Promise<LearnedLesson[]>;
export declare function recordLesson(params: {
    lesson: string;
    fix: string;
    mistake?: string;
    area?: LessonArea;
    scopes?: string[];
    origin?: LearnedLesson['origin'];
    promoteRegex?: string;
    severity?: 'hard-block' | 'warn' | 'contextual';
}): Promise<{
    lesson: LearnedLesson;
    reinforced: boolean;
    promotedRuleId?: string;
}>;
export declare function getRelevantLessons(scope?: string, area?: LessonArea): Promise<LearnedLesson[]>;
