import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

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

export const INSTALL_BUNDLES: Record<'gsap' | 'lenis' | 'three' | 'r3f' | 'all', string[]> = {
  gsap: ['gsap', '@gsap/react'],
  lenis: ['lenis'],
  three: ['three', '@types/three'],
  r3f: ['three', '@types/three', '@react-three/fiber', '@react-three/drei'],
  all: ['gsap', '@gsap/react', 'lenis', 'three', '@types/three', '@react-three/fiber', '@react-three/drei'],
};

export const MOTION_3D_CATALOGUE: Record<Motion3dDomain, TechKnowledgeModule> = {
  lenis: {
    id: 'lenis',
    name: 'Lenis (Darkroom Engineering)',
    installCommand: 'npm install lenis',
    packages: ['lenis'],
    docsUrls: ['https://github.com/darkroomengineering/lenis/blob/main/README.md'],
    coreApis: [
      'new Lenis({ lerp, duration, easing, orientation, gestureOrientation, smoothWheel, syncTouch, autoRaf, wheelMultiplier, touchMultiplier, infinite })',
      'lenis.on("scroll", cb)',
      'lenis.raf(timeMs)',
      'lenis.scrollTo(target, { offset, duration, immediate })',
      'import "lenis/dist/lenis.css"',
      '<ReactLenis root options={{ autoRaf: false }} ref={lenisRef}>',
      'useLenis((lenis) => ...)',
      'data-lenis-prevent (nested scroll containers/modals)',
    ],
    bestPractices: [
      'Always import lenis/dist/lenis.css so scroll-behavior: auto, iframe pointer safety, and [data-lenis-prevent] behave properly.',
      'When pairing with GSAP ScrollTrigger, set autoRaf: false, hook lenis.on("scroll", ScrollTrigger.update), drive lenis.raf(time * 1000) from gsap.ticker.add, and call gsap.ticker.lagSmoothing(0).',
      'Use lerp ~0.08–0.12 for editorial smoothness; keep syncTouch: false unless specifically designing custom touch inertia.',
      'Disable/bypass smooth scrolling under prefers-reduced-motion: reduce.',
      'Do NOT run Lenis and GSAP ScrollSmoother simultaneously — choose one smooth scroller per app.',
    ],
    gotchas: [
      'Forgetting autoRaf: false while adding lenis.raf to gsap.ticker causes double-rAF scroll jitter.',
      'Forgetting data-lenis-prevent on inner scrollable drawers/modals traps wheel scrolling on the background page.',
      'CSS scroll-behavior: smooth on html fights Lenis unless lenis.css overrides it.',
    ],
    recipe: `import 'lenis/dist/lenis.css';
import { ReactLenis } from 'lenis/react';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<any>(null);
  useEffect(() => {
    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(update); };
  }, []);
  return <ReactLenis root ref={lenisRef} options={{ autoRaf: false, lerp: 0.09, smoothWheel: true }}>{children}</ReactLenis>;
}`,
  },
  threejs: {
    id: 'threejs',
    name: 'Three.js',
    installCommand: 'npm install three @types/three',
    packages: ['three', '@types/three'],
    docsUrls: ['https://threejs.org/docs/', 'https://threejs.org/manual/'],
    coreApis: [
      'THREE.WebGLRenderer',
      'THREE.Scene',
      'THREE.PerspectiveCamera',
      'THREE.BufferGeometry / BufferAttribute',
      'THREE.MeshStandardMaterial (PBR metallic-roughness)',
      'THREE.ShaderMaterial / RawShaderMaterial',
      'THREE.PMREMGenerator (environment reflections)',
      'EffectComposer (post-processing passes)',
      'renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))',
      'geometry.dispose() / material.dispose() / texture.dispose() / renderer.dispose()',
    ],
    bestPractices: [
      'Always cap DPR to Math.min(window.devicePixelRatio, 2) so 3x–4x screens never blow up GPU fill-rate.',
      'Use PMREMGenerator + real CC0 HDRI environment maps (Poly Haven) so MeshStandardMaterial reflections look physically grounded.',
      'Handle resize events cleanly: update camera.aspect, call camera.updateProjectionMatrix(), and renderer.setSize().',
      'Dispose every geometry, material, texture, render target, and renderer on unmount to prevent VRAM leaks.',
      'Pause/throttle offscreen canvases with IntersectionObserver and provide a static fallback for prefers-reduced-motion.',
    ],
    gotchas: [
      'Allocating new THREE.Vector3/Matrix4/BufferGeometry inside the render loop triggers GC spikes and frame drops.',
      'Forgetting dispose() across SPA route transitions leaks GPU memory until WebGL context loss occurs.',
    ],
    recipe: `import * as THREE from 'three';
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height);
// On resize:
camera.aspect = width / height;
camera.updateProjectionMatrix();
renderer.setSize(width, height);
// On unmount:
geometry.dispose(); material.dispose(); renderer.dispose();`,
  },
  webgl: {
    id: 'webgl',
    name: 'WebGL / WebGL2 API (MDN)',
    installCommand: 'Built-in browser API (no npm package required)',
    packages: [],
    docsUrls: ['https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API'],
    coreApis: [
      'gl.createShader / shaderSource / compileShader / getShaderInfoLog',
      'gl.createProgram / attachShader / linkProgram / getProgramInfoLog',
      'gl.createBuffer / bindBuffer (ARRAY_BUFFER, ELEMENT_ARRAY_BUFFER, UNIFORM_BUFFER)',
      'gl.createVertexArray / bindVertexArray (core in WebGL 2)',
      'gl.createTexture / activeTexture / texImage2D / texParameteri',
      'gl.getUniformLocation / uniform1f / uniform2fv / uniformMatrix4fv',
      'webglcontextlost / webglcontextrestored events',
    ],
    bestPractices: [
      'Always check gl.getShaderParameter(shader, gl.COMPILE_STATUS) and gl.getProgramParameter(program, gl.LINK_STATUS) with info logs.',
      'Use VAOs (gl.createVertexArray) in WebGL2 to restore vertex attribute configurations in a single call.',
      'Always attach webglcontextlost (call event.preventDefault()) and webglcontextrestored listeners to recover gracefully.',
      'Never use GLSL reserved words as variable names: sample, patch, flat, filter, input, output, centroid, asm, class, enum, typedef, union, public, goto, or gl_* prefixes.',
    ],
    gotchas: [
      'A silent blank canvas with no JS exception usually means a GLSL shader compile error using a reserved identifier like `sample`, `filter`, `flat`, or `output`.',
      'Unbounded textures/draw calls on mobile trigger webglcontextlost without warning.',
    ],
    recipe: `canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  cancelAnimationFrame(rafId);
}, false);
canvas.addEventListener('webglcontextrestored', () => initResources(), false);`,
  },
  r3f: {
    id: 'r3f',
    name: 'React Three Fiber (R3F) + Drei',
    installCommand: 'npm install three @types/three @react-three/fiber @react-three/drei',
    packages: ['three', '@types/three', '@react-three/fiber', '@react-three/drei'],
    docsUrls: ['https://r3f.docs.pmnd.rs/getting-started/introduction'],
    coreApis: [
      '<Canvas frameloop="always|demand|never" dpr={[1, 2]} gl={{ ... }} shadows>',
      'useFrame((state, delta) => ...) (mutates refs directly, zero setState)',
      'useThree((s) => ({ gl, scene, camera, viewport, size }))',
      'useLoader(GLTFLoader, url) with React <Suspense>',
      'onClick / onPointerOver / onPointerOut / onPointerMove / onPointerMissed',
      'state.performance.regress()',
    ],
    bestPractices: [
      'Match R3F major version to React: @react-three/fiber@8 for React 18, @react-three/fiber@9+ for React 19.',
      'Always pass dpr={[1, 2]} on <Canvas> and wrap async models/textures in <Suspense fallback={null}>.',
      'Never call React setState inside useFrame — mutate meshRef.current directly using delta for frame-rate independence.',
      'R3F auto-disposes JSX-created geometries and materials on unmount; reuse heavy instances via useLoader caching or useMemo.',
      'Use frameloop="demand" for static/interactive product viewers to save battery and GPU.',
    ],
    gotchas: [
      'Calling useFrame/useThree outside a <Canvas> descendant throws a context error.',
      'Creating new geometries/materials inline inside fast-re-rendering components causes GC stutter and churn.',
    ],
    recipe: `import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Suspense } from '@react-three/drei';
import { useRef } from 'react';
import type * as THREE from 'three';

function SpinningMesh() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => { if (ref.current) ref.current.rotation.y += delta * 0.4; });
  return <mesh ref={ref}><boxGeometry /><meshStandardMaterial roughness={0.35} metalness={0.6} /></mesh>;
}

export function Scene() {
  return <Canvas dpr={[1, 2]} frameloop="always"><ambientLight intensity={0.4} /><SpinningMesh /></Canvas>;
}`,
  },
};

export function listMotion3dCatalogue(domain?: Motion3dDomain) {
  if (domain && MOTION_3D_CATALOGUE[domain]) {
    return { domain, module: MOTION_3D_CATALOGUE[domain], installBundles: INSTALL_BUNDLES };
  }
  return {
    domains: Object.keys(MOTION_3D_CATALOGUE) as Motion3dDomain[],
    modules: Object.values(MOTION_3D_CATALOGUE),
    installBundles: INSTALL_BUNDLES,
  };
}

export function getRequiredInstallCommands(opts: {
  usesGsap?: boolean;
  usesLenis?: boolean;
  usesThreeOrR3f?: boolean;
  framework?: 'react' | 'vanilla';
}): string[] {
  const pkgs = new Set<string>();
  if (opts.usesGsap !== false) {
    pkgs.add('gsap');
    if (opts.framework !== 'vanilla') pkgs.add('@gsap/react');
  }
  if (opts.usesLenis) pkgs.add('lenis');
  if (opts.usesThreeOrR3f) {
    pkgs.add('three');
    pkgs.add('@types/three');
    if (opts.framework !== 'vanilla') {
      pkgs.add('@react-three/fiber');
      pkgs.add('@react-three/drei');
    }
  }
  if (pkgs.size === 0) return [];
  return [`npm install ${Array.from(pkgs).join(' ')}`];
}

/**
 * Installs missing GSAP / Lenis / Three / R3F packages directly into a target project
 * after checking its package.json so already-present deps aren't reinstalled.
 */
export async function installStackForProject(params: {
  projectDir: string;
  bundle: 'gsap' | 'lenis' | 'three' | 'r3f' | 'all';
}): Promise<{
  projectDir: string;
  requested: string[];
  alreadyInstalled: string[];
  installed: string[];
  command: string | null;
}> {
  const targetDir = path.resolve(params.projectDir);
  const pkgJsonPath = path.join(targetDir, 'package.json');
  const raw = await fs.readFile(pkgJsonPath, 'utf8');
  const pkg = JSON.parse(raw) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const present = new Set([
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ]);

  const requested = INSTALL_BUNDLES[params.bundle];
  const alreadyInstalled = requested.filter((p) => present.has(p));
  const missing = requested.filter((p) => !present.has(p));
  if (missing.length === 0) {
    return { projectDir: targetDir, requested, alreadyInstalled, installed: [], command: null };
  }

  const command = `npm install ${missing.join(' ')}`;
  await execFileAsync('npm', ['install', ...missing, '--no-audit', '--no-fund'], {
    cwd: targetDir,
    timeout: 120_000,
  });

  return { projectDir: targetDir, requested, alreadyInstalled, installed: missing, command };
}
