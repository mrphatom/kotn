export declare function cacheGet<T>(namespace: string, key: string, maxAgeMs?: number): Promise<T | null>;
export declare function cacheSet(namespace: string, key: string, value: unknown): Promise<void>;
export declare function cacheInvalidate(namespace?: string, url?: string): Promise<{
    cleared: number;
    scope: string;
}>;
export declare function saveJobResult(jobId: string, payload: Record<string, unknown>): Promise<string>;
export declare function loadJobResult(jobId: string): Promise<Record<string, unknown> | null>;
