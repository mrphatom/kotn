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

export function analyzeBundleMotionAndShaders(scriptBodies: string[]): BundleForensicsReport {
  const easings = new Set<string>();
  const durations = new Set<number>();
  const stConfigs = new Set<string>();
  const lenisConfigs = new Set<string>();
  const plugins = new Set<string>();
  const uniforms = new Set<string>();
  const materials = new Set<string>();
  const postPasses = new Set<string>();

  const EASE_RX = /ease\s*:\s*["']((?:power[1-4]|expo|circ|sine|quad|cubic|quart|quint|back|elastic|bounce|steps|none)[^"']{0,32})["']/g;
  const DUR_RX = /duration\s*:\s*(\d+(?:\.\d+)?)/g;
  const ST_RX = /scrollTrigger\s*:\s*\{[^{}]{10,260}\}/g;
  const LENIS_RX = /new\s+[A-Za-z0-9_$]*Lenis\s*\(\s*\{[^{}]{5,260}\}\s*\)|lerp\s*:\s*0\.\d+[^}]{0,120}(?:wheelMultiplier|smoothWheel|touchMultiplier)[^}]{0,120}/g;
  const UNIFORM_RX = /\b(u[A-Z][a-zA-Z0-9_]{1,28}|u_[a-z][a-zA-Z0-9_]{1,28})\b\s*:\s*\{\s*value\s*:/g;

  const PLUGIN_CHECKS: Array<[string, RegExp]> = [
    ['ScrollTrigger', /ScrollTrigger/],
    ['SplitText', /SplitText/],
    ['Draggable', /Draggable\.create/],
    ['Flip', /Flip\.getState/],
    ['MotionPathPlugin', /MotionPathPlugin/],
    ['ScrollSmoother', /ScrollSmoother/],
    ['Observer', /Observer\.create/],
    ['CustomEase', /CustomEase/],
  ];

  const MAT_CHECKS: Array<[string, RegExp]> = [
    ['ShaderMaterial', /ShaderMaterial/],
    ['RawShaderMaterial', /RawShaderMaterial/],
    ['MeshPhysicalMaterial', /MeshPhysicalMaterial/],
    ['MeshStandardMaterial', /MeshStandardMaterial/],
    ['MeshMatcapMaterial', /MeshMatcapMaterial/],
    ['MeshTransmissionMaterial', /MeshTransmissionMaterial/],
    ['PointsMaterial', /PointsMaterial/],
    ['onBeforeCompile', /onBeforeCompile/],
  ];

  const PASS_CHECKS: Array<[string, RegExp]> = [
    ['EffectComposer', /EffectComposer/],
    ['UnrealBloomPass / Bloom', /UnrealBloomPass|BloomEffect/],
    ['ChromaticAberration', /ChromaticAberration/],
    ['DepthOfField', /DepthOfField|BokehPass/],
    ['Noise / FilmGrain', /NoiseEffect|FilmPass/],
    ['Vignette', /VignetteEffect/],
    ['SMAA / FXAA', /SMAAEffect|FXAAShader/],
    ['RenderPass / ShaderPass', /ShaderPass|RenderPass/],
  ];

  for (const body of scriptBodies) {
    if (!body || body.length < 50) continue;

    for (const m of body.matchAll(EASE_RX)) {
      if (easings.size < 30) easings.add(m[1]);
    }
    for (const m of body.matchAll(DUR_RX)) {
      const n = parseFloat(m[1]);
      if (n > 0 && n <= 30 && durations.size < 25) durations.add(n);
    }
    for (const m of body.matchAll(ST_RX)) {
      if (stConfigs.size < 20) stConfigs.add(m[0].replace(/\s+/g, ' ').slice(0, 220));
    }
    for (const m of body.matchAll(LENIS_RX)) {
      if (lenisConfigs.size < 6) lenisConfigs.add(m[0].replace(/\s+/g, ' ').slice(0, 240));
    }
    for (const m of body.matchAll(UNIFORM_RX)) {
      if (uniforms.size < 60) uniforms.add(m[1]);
    }
    for (const [name, rx] of PLUGIN_CHECKS) {
      if (rx.test(body)) plugins.add(name);
    }
    for (const [name, rx] of MAT_CHECKS) {
      if (rx.test(body)) materials.add(name);
    }
    for (const [name, rx] of PASS_CHECKS) {
      if (rx.test(body)) postPasses.add(name);
    }
  }

  return {
    scannedScripts: scriptBodies.length,
    gsapEasings: Array.from(easings).sort(),
    gsapDurations: Array.from(durations).sort((a, b) => a - b),
    scrollTriggerConfigs: Array.from(stConfigs),
    lenisConfigs: Array.from(lenisConfigs),
    gsapPluginsDetected: Array.from(plugins).sort(),
    shaderUniformNames: Array.from(uniforms).sort(),
    threeMaterialsDetected: Array.from(materials).sort(),
    postProcessingPasses: Array.from(postPasses).sort(),
  };
}
