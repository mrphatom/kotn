/**
 * Self-contained browser runtime instrumentation injected BEFORE any page JS executes.
 *
 * Upgraded v3.1 Heavy-WebGL + Three.js/R3F + Bundled-Motion Engine:
 *  - Forces `preserveDrawingBuffer: true` on WebGL/WebGL2 contexts so live canvas PNG grabs work 100%.
 *  - Intercepts WeakMap.prototype.set to capture live React Three Fiber / Three.js Scene & Camera
 *    instances EVEN inside 100% minified ES production bundles (no `window.THREE` required!).
 *  - Tracks GPU driver telemetry: FBO post-processing passes (`bindFramebuffer`), instanced draws
 *    (`drawArraysInstanced`/`drawElementsInstanced`), GPU texture dimensions (`texImage2D`),
 *    vertex/index buffer uploads (`bufferData`), active vs dead & custom vs boilerplate GLSL shaders,
 *    and live runtime uniforms.
 *  - Exports live Three.js mesh geometry + PBR materials to valid glTF 2.0 JSON (`__SITECRAFT_EXPORT_GLTF__`).
 *  - Exposes live rAF timing sampler (`__SITECRAFT_SAMPLE_RAF__`) to measure exact animation curves
 *    while scrolling or interacting.
 */
export declare function getBrowserInitScript(): string;
