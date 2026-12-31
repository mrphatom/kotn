export type Motion3dDomain = 'lenis' | 'threejs' | 'webgl' | 'r3f';
export interface TechKnowledgeModule {
    id: Motion3dDomain;
    name: string;
    installCommand: string;
    packages: string[];
    docsUrls: string[];
    coreApis: string[];
    bestPractices: string[];
    gotchas: string[];
    recipe: string;
}
export declare const INSTALL_BUNDLES: Record<'gsap' | 'lenis' | 'three' | 'r3f' | 'all', string[]>;
export declare const MOTION_3D_CATALOGUE: Record<Motion3dDomain, TechKnowledgeModule>;
export declare function listMotion3dCatalogue(domain?: Motion3dDomain): {
    domain: Motion3dDomain;
    module: TechKnowledgeModule;
    installBundles: Record<"all" | "lenis" | "gsap" | "r3f" | "three", string[]>;
    domains?: undefined;
    modules?: undefined;
} | {
    domains: Motion3dDomain[];
    modules: TechKnowledgeModule[];
    installBundles: Record<"all" | "lenis" | "gsap" | "r3f" | "three", string[]>;
    domain?: undefined;
    module?: undefined;
};
export declare function getRequiredInstallCommands(opts: {
    usesGsap?: boolean;
    usesLenis?: boolean;
    usesThreeOrR3f?: boolean;
    framework?: 'react' | 'vanilla';
}): string[];
/**
 * Installs missing GSAP / Lenis / Three / R3F packages directly into a target project
 * after checking its package.json so already-present deps aren't reinstalled.
 */
export declare function installStackForProject(params: {
    projectDir: string;
    bundle: 'gsap' | 'lenis' | 'three' | 'r3f' | 'all';
}): Promise<{
    projectDir: string;
    requested: string[];
    alreadyInstalled: string[];
    installed: string[];
    command: string | null;
}>;
