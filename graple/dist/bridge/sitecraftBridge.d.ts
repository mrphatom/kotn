export declare function syncSitecraftVault(): Promise<unknown>;
export declare function getSitecraftVaultStats(): Promise<unknown>;
export declare function captureReferenceViaSitecraft(url: string): Promise<{
    url: string;
    summary: unknown;
}>;
