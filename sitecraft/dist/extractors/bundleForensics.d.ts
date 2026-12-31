/**
 * Static JS bundle motion & shader forensics.
 * When GSAP, ScrollTrigger, Lenis, or custom ShaderMaterials are ES-bundled out of `window`,
 * their exact easings, durations, scrollTrigger configs, and Lenis parameters still live in
 * the loaded JS bundles. This module extracts those factual parameters cleanly.
 */
export interface BundleForensicsReport {
    scannedScripts: number;
    gsapEasings: string[];
    gsapDurations: number[];
    scrollTriggerConfigs: string[];
    lenisConfigs: string[];
    gsapPluginsDetected: string[];
    shaderUniformNames: string[];
    threeMaterialsDetected: string[];
    postProcessingPasses: string[];
}
export declare function analyzeBundleMotionAndShaders(scriptBodies: string[]): BundleForensicsReport;
