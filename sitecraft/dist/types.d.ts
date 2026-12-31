export interface CapturedShader {
    id: number;
    type: 'VERTEX_SHADER' | 'FRAGMENT_SHADER';
    source: string;
    usedInActiveProgram: boolean;
    isCustomShader: boolean;
    canvasSize: string;
    lineCount: number;
}
export interface CapturedUniform {
    programId: number;
    name: string;
    setter: string;
    sampleValue: unknown;
}
export interface SceneGraphNode {
    name: string;
    type: string;
    geometry?: string;
    material?: string;
    vertices?: number;
    position?: number[];
    scale?: number[];
    childrenCount: number;
}
export interface WebGLReport {
    contexts: Array<{
        type: string;
        width: number;
        height: number;
        drawCalls: number;
        programsLinked: number;
        activePrograms: number;
    }>;
    shaders: CapturedShader[];
    uniforms: CapturedUniform[];
    sceneGraphs: Array<{
        canvasSize: string;
        camera?: {
            type: string;
            fov?: number;
            position?: number[];
        };
        lights: Array<{
            type: string;
            intensity?: number;
            color?: string;
        }>;
        meshes: SceneGraphNode[];
        totalMeshes: number;
        totalTriangles: number;
    }>;
}
export interface GSAPCallRecord {
    method: string;
    targets: string;
    vars: Record<string, unknown>;
}
export interface LenisInfo {
    detected: boolean;
    classOnHtml: boolean;
    options: Record<string, unknown> | null;
}
export interface ScrollMotionTrack {
    scrollY: number;
    scrollPct: number;
    changedCount: number;
    samples: Array<{
        selector: string;
        transformBefore: string;
        transformAfter: string;
        opacityBefore: string;
        opacityAfter: string;
        clipPathBefore?: string;
        clipPathAfter?: string;
    }>;
}
export type ScrollCouplingClass = 'scroll-exit' | 'parallax-lag' | 'parallax-lead' | 'fixed-bg' | 'pinned-track' | 'viewport-scrub';
export interface ScrollCouplingSample {
    scrollY: number;
    scrollPct: number;
    rectTop: number;
    rectHeight: number;
    translateY: number;
    scaleX: number;
    scaleY: number;
    opacity: number;
    clipPath: string;
    filter: string;
}
export interface ScrollCouplingCurve {
    selector: string;
    tag: string;
    classification: ScrollCouplingClass;
    velocityRatio: number;
    plateauSteps: number;
    ancestorOverflowHidden: boolean;
    hasStickyAncestor: boolean;
    opacityChanged: boolean;
    clipPathChanged: boolean;
    scaleChanged: boolean;
    filterChanged: boolean;
    scrollSpanPct: [number, number];
    samples: ScrollCouplingSample[];
}
export interface AnimationReport {
    libraries: string[];
    gsapCalls: GSAPCallRecord[];
    scrollTriggers: Array<Record<string, unknown>>;
    pinSpacerCount: number;
    lenis: LenisInfo;
    cssAnimations: Array<{
        name: string;
        target: string;
        duration: number | string;
        easing: string;
        iterations: number | string;
        playState: string;
    }>;
    keyframes: Array<{
        name: string;
        body: string;
    }>;
    eventListeners: Array<{
        type: string;
        target: string;
        count: number;
    }>;
    scrollMotionDiffs: ScrollMotionTrack[];
    scrollCouplingCurves?: ScrollCouplingCurve[];
}
export interface InteractionStateDiff {
    selector: string;
    tag: string;
    text: string;
    transition: string;
    cursor: string;
    changes: Record<string, {
        before: string;
        after: string;
    }>;
}
export interface ResponsiveSnapshot {
    width: number;
    height: number;
    overflowX: boolean;
    scrollHeight: number;
    screenshot: string;
    landmarkDiffs: Array<{
        selector: string;
        display: string;
        flexDirection: string;
        gridTemplateColumns: string;
        fontSize: string;
        width: number;
        height: number;
    }>;
}
export interface DesignSystemReport {
    cssVariables: Record<string, string>;
    pageBackground?: string | null;
    pageText?: string | null;
    colors: Array<{
        hex: string;
        rgba: string;
        count: number;
        roles: string[];
    }>;
    fonts: {
        loaded: Array<{
            family: string;
            weight: string;
            style: string;
            status: string;
        }>;
        fontFaces: string[];
        licensedHostWarnings: string[];
        scale: Array<{
            tag: string;
            fontFamily: string;
            fontSize: string;
            fontWeight: string;
            lineHeight: string;
            letterSpacing: string;
            textTransform: string;
            sample: string;
        }>;
    };
    spacingScale: Array<{
        value: string;
        count: number;
    }>;
    radii: Array<{
        value: string;
        count: number;
    }>;
    shadows: Array<{
        value: string;
        count: number;
    }>;
    gradients?: Array<{
        value: string;
        count: number;
    }>;
    easingsAndDurations: {
        easings: Array<{
            value: string;
            count: number;
        }>;
        durations: Array<{
            value: string;
            count: number;
        }>;
    };
    zIndexLayers: Array<{
        value: string;
        selector: string;
    }>;
    breakpointsDetected: number[];
    layoutSections: Array<{
        index: number;
        tag: string;
        id: string;
        className: string;
        rect: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        display: string;
        position: string;
        backgroundColor: string;
        heading: string;
        textSample: string;
    }>;
}
export interface DomReport {
    title: string;
    lang: string;
    meta: Record<string, string>;
    headings: Array<{
        level: number;
        text: string;
        id: string;
    }>;
    landmarks: Array<{
        tag: string;
        role: string;
        id: string;
        ariaLabel: string;
    }>;
    links: {
        internal: string[];
        external: string[];
    };
    forms: Array<{
        action: string;
        method: string;
        inputs: string[];
    }>;
    inlineSvgs: Array<{
        index: number;
        viewBox: string;
        width: string;
        height: string;
        pathCount: number;
        hasMaskOrClip: boolean;
    }>;
    frameworkPayloads: string[];
    jsonLd: unknown[];
}
export interface AssetRecord {
    url: string;
    localPath: string;
    category: 'image' | 'font' | 'model' | 'media' | 'shader' | 'style' | 'script' | 'other';
    contentType: string;
    sizeBytes: number;
}
export interface CaptureModes {
    assets?: boolean;
    coverage?: boolean;
    designSystem?: boolean;
    dom?: boolean;
    webgl?: boolean;
    animations?: boolean;
    scrollMotion?: boolean;
    interactions?: boolean;
    responsive?: boolean;
    sourceMaps?: boolean;
    screenshots?: boolean;
    zip?: boolean;
}
export interface CaptureOptions {
    url: string;
    outDir?: string;
    viewportWidth?: number;
    viewportHeight?: number;
    scrollSteps?: number;
    waitAfterLoadMs?: number;
    maxMeshes?: number;
    maxSourceMaps?: number;
    modes?: CaptureModes;
}
export interface InteractionAction {
    action: 'hover' | 'click' | 'move_mouse' | 'scroll' | 'wheel' | 'type' | 'fill' | 'press' | 'select' | 'wait';
    selector?: string;
    x?: number;
    y?: number;
    delta_y?: number;
    text?: string;
    key?: string;
    ms?: number;
    capture_screenshot?: boolean;
}
export interface InteractionRunResult {
    url: string;
    outDir: string;
    steps: Array<{
        index: number;
        action: string;
        target: string;
        screenshot?: string;
        styleDiffs?: Record<string, {
            before: string;
            after: string;
        }>;
        domMutations: number;
        urlAfter: string;
        error?: string;
    }>;
}
export interface FullCaptureResult {
    url: string;
    title: string;
    outDir: string;
    zipPath?: string;
    briefPath: string;
    briefMarkdown: string;
    profile: {
        title: string;
        description: string;
        canonical: string;
        libraries: string[];
        frameworkPayloads: string[];
        canvasCount: number;
        svgCount: number;
        videoCount: number;
        wordCount: number;
        scrollHeight: number;
        responseHeaders: Record<string, string>;
    };
    dom?: DomReport;
    designSystem?: DesignSystemReport;
    animations?: AnimationReport;
    interactionStates?: InteractionStateDiff[];
    responsive?: ResponsiveSnapshot[];
    webgl?: WebGLReport;
    assets: AssetRecord[];
    sourceMapFiles: string[];
    screenshots: string[];
    motionFrames: string[];
    limitations: string[];
}
