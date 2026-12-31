export type GsapCategory = 'scroll' | 'svg' | 'ui-interaction' | 'text' | 'easing' | 'physics' | 'devtools-canvas' | 'react';
export interface GsapPluginEntry {
    id: string;
    name: string;
    category: GsapCategory;
    importPath: string;
    registerName: string;
    summary: string;
    keyApis: string[];
    whenToUse: string;
    gotchas: string[];
    recipe: string;
    docsUrl: string;
    licenseNote: string;
}
export interface GsapCoreMethodEntry {
    name: string;
    group: 'tween' | 'timeline' | 'lifecycle' | 'perf' | 'global' | 'utils';
    signature: string;
    summary: string;
    whenToUse: string;
}
export declare const GSAP_CATALOGUE_VERSION = "3.13+ (100% Free Standard No-Charge License)";
export declare const GSAP_PLUGINS: GsapPluginEntry[];
export declare const GSAP_CORE_METHODS: GsapCoreMethodEntry[];
export declare const GSAP_LENIS_CANONICAL_SYNC = "import Lenis from 'lenis';\nimport gsap from 'gsap';\nimport { ScrollTrigger } from 'gsap/ScrollTrigger';\n\ngsap.registerPlugin(ScrollTrigger);\n\n// Single rAF driver: Lenis autoRaf MUST be false\nconst lenis = new Lenis({ autoRaf: false, lerp: 0.09, smoothWheel: true });\nlenis.on('scroll', ScrollTrigger.update);\ngsap.ticker.add((time) => lenis.raf(time * 1000));\ngsap.ticker.lagSmoothing(0);";
export declare function listGsapCatalogue(category?: GsapCategory): {
    version: string;
    totalPlugins: number;
    filteredCount: number;
    categories: string[];
    plugins: GsapPluginEntry[];
    coreMethods: GsapCoreMethodEntry[];
    lenisSyncRecipe: string;
};
export declare function searchGsapPlugin(query: string): GsapPluginEntry[];
export declare function recommendGsapStackForVertical(category: string): string[];
