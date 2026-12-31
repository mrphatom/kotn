export declare const UI_PRINCIPLES: Record<string, string>;
export declare const UX_PRINCIPLES: Record<string, string>;
export declare const PLATFORM_GUIDES: Record<string, string>;
export declare const REVIEW_RULES: Record<string, string[]>;
export declare function queryPrinciples(bank: Record<string, string>, topic?: string, query?: string): {
    matchedTopics: string[];
    content: string;
};
