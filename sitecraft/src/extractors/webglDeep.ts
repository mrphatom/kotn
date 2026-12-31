import fs from 'node:fs/promises';
import path from 'node:path';
import type { Page } from 'playwright';
import type { WebGLReport } from '../types.js';

export interface DeepWebGLResult extends WebGLReport {
  canvasFrames: string[];
  enginesDetected: string[];
  gltfPath?: string;
  gpuStats: {
    totalFboPasses: number;
    totalInstancedDraws: number;
    maxInstanceCount: number;
    totalUploadedBufferKb: number;
    gpuTexturesCount: number;
  };
}

export async function extractDeepWebGL(
  page: Page,
  outDir: string,
  opts: { captureFrames?: boolean; maxMeshes?: number; exportGltf?: boolean } = {}
): Promise<DeepWebGLResult> {
  const raw = await page.evaluate((maxMeshes) => {
    const winAny = window as unknown as {
      __SITECRAFT__?: {
        webgl?: {
          contexts: Array<{
            type: string;
            canvas: HTMLCanvasElement;
            drawCalls: number;
            instancedDrawCalls: number;
            maxInstanceCount: number;
            fboPassCount: number;
            uploadedBufferBytes: number;
            textures: Array<{ width: number; height: number; internalFormat: number }>;
            programsLinked: number;
            activeProgramIds: Set<number>;
          }>;
          shaders: Map<number, WebGLReport['shaders'][number]>;
          uniforms: Map<string, WebGLReport['uniforms'][number]>;
        };
      };
      __SITECRAFT_INSPECT_SCENES__?: (max: number) => WebGLReport['sceneGraphs'];
      __SITECRAFT_EXPORT_GLTF__?: () => { gltf: unknown; binBase64: string; meshCount: number; byteLength: number } | null;
      THREE?: unknown;
      BABYLON?: unknown;
      Cesium?: unknown;
      PIXI?: unknown;
    };

    const webgl = winAny.__SITECRAFT__?.webgl;
    const sceneGraphs = winAny.__SITECRAFT_INSPECT_SCENES__
      ? winAny.__SITECRAFT_INSPECT_SCENES__(maxMeshes)
      : [];

    const enginesDetected: string[] = [];
    const shaders = webgl ? Array.from(webgl.shaders.values()) : [];
    const joinedSrc = shaders.map((s) => s.source.slice(0, 400)).join('\n');

    if (
      winAny.THREE ||
      sceneGraphs.length > 0 ||
      /THREE|three\.js|#define STANDARD|gl_Position = projectionMatrix/.test(joinedSrc)
    ) {
      enginesDetected.push('Three.js');
    }
    if (winAny.BABYLON || /babylon/i.test(joinedSrc)) enginesDetected.push('Babylon.js');
    if (winAny.Cesium || /czm_/i.test(joinedSrc)) enginesDetected.push('CesiumJS');
    if (winAny.PIXI || /pixi/i.test(joinedSrc)) enginesDetected.push('PixiJS');
    if (enginesDetected.length === 0 && (webgl?.contexts.length ?? 0) > 0) {
      enginesDetected.push('Raw WebGL / Custom Renderer');
    }

    const frameDataUrls: Array<{ idx: number; size: string; dataUrl: string }> = [];
    let totalFboPasses = 0;
    let totalInstancedDraws = 0;
    let maxInstanceCount = 0;
    let totalUploadedBytes = 0;
    let gpuTexturesCount = 0;

    if (webgl) {
      webgl.contexts.forEach((c, idx) => {
        totalFboPasses += c.fboPassCount || 0;
        totalInstancedDraws += c.instancedDrawCalls || 0;
        if ((c.maxInstanceCount || 0) > maxInstanceCount) maxInstanceCount = c.maxInstanceCount || 0;
        totalUploadedBytes += c.uploadedBufferBytes || 0;
        gpuTexturesCount += c.textures?.length || 0;

        try {
          if (c.canvas && c.canvas.width > 10 && c.canvas.height > 10) {
            const du = c.canvas.toDataURL('image/png');
            if (du && du.length > 200) {
              frameDataUrls.push({ idx, size: `${c.canvas.width}x${c.canvas.height}`, dataUrl: du });
            }
          }
        } catch {}
      });
    }

    let gltfExport: { gltf: unknown; binBase64: string; meshCount: number; byteLength: number } | null = null;
    try {
      if (winAny.__SITECRAFT_EXPORT_GLTF__) {
        gltfExport = winAny.__SITECRAFT_EXPORT_GLTF__();
      }
    } catch {}

    return {
      contexts: webgl
        ? webgl.contexts.map((c) => ({
            type: c.type,
            width: c.canvas?.width || 0,
            height: c.canvas?.height || 0,
            drawCalls: c.drawCalls,
            programsLinked: c.programsLinked,
            activePrograms: c.activeProgramIds?.size || 0,
          }))
        : [],
      shaders,
      uniforms: webgl ? Array.from(webgl.uniforms.values()) : [],
      sceneGraphs,
      enginesDetected,
      frameDataUrls,
      gltfExport,
      gpuStats: {
        totalFboPasses,
        totalInstancedDraws,
        maxInstanceCount,
        totalUploadedBufferKb: Number((totalUploadedBytes / 1024).toFixed(1)),
        gpuTexturesCount,
      },
    };
  }, opts.maxMeshes ?? 60);

  const canvasFrames: string[] = [];
  if (opts.captureFrames !== false && raw.frameDataUrls.length > 0) {
    const framesDir = path.join(outDir, 'screenshots');
    await fs.mkdir(framesDir, { recursive: true });
    for (const f of raw.frameDataUrls.slice(0, 6)) {
      const b64 = f.dataUrl.replace(/^data:image\/png;base64,/, '');
      const dest = path.join(framesDir, `webgl-canvas-${f.idx}-${f.size}.png`);
      await fs.writeFile(dest, Buffer.from(b64, 'base64'));
      canvasFrames.push(dest);
    }
  }

  let gltfPath: string | undefined;
  if (opts.exportGltf !== false && raw.gltfExport) {
    const dir3d = path.join(outDir, 'models', 'scene');
    await fs.mkdir(dir3d, { recursive: true });
    gltfPath = path.join(dir3d, 'scene.gltf');
    await fs.writeFile(gltfPath, JSON.stringify(raw.gltfExport.gltf, null, 2), 'utf8');
    await fs.writeFile(path.join(dir3d, 'scene.bin'), Buffer.from(raw.gltfExport.binBase64, 'base64'));
  }

  return {
    contexts: raw.contexts,
    shaders: raw.shaders,
    uniforms: raw.uniforms,
    sceneGraphs: raw.sceneGraphs,
    canvasFrames,
    enginesDetected: raw.enginesDetected,
    gltfPath,
    gpuStats: raw.gpuStats,
  };
}
