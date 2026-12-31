const OPEN_SOURCE_LIBRARY_MAP = {
    heroAndFooter: [
        {
            bucket: 'open-source',
            category: 'hero-footer',
            name: 'React Bits (reactbits.dev)',
            usage: 'Animated hero backgrounds (beams, spotlights, particles), kinetic text reveals, and interactive micro-interactions.',
            licenseNote: 'MIT / Free open source.',
        },
        {
            bucket: 'open-source',
            category: 'hero-footer',
            name: 'Magic UI (magicui.design)',
            usage: 'High-impact landing heroes, marquee footers, interactive borders, dock components (React + Tailwind + Motion).',
            licenseNote: 'MIT / Free open source.',
        },
        {
            bucket: 'open-source',
            category: 'hero-footer',
            name: 'Aceternity UI Free Tier (ui.aceternity.com)',
            usage: '3D card tilts, canvas-reveal hero backdrops, parallax wrappers, and multi-column footers.',
            licenseNote: 'Free core tier (check pro components).',
        },
        {
            bucket: 'open-source',
            category: 'hero-footer',
            name: 'useLayouts (uselayouts.com) + shadcn/ui (ui.shadcn.com)',
            usage: 'Accessible primitives, clean drawer menus, staggered footers, and composable UI blocks.',
            licenseNote: 'MIT / Free open source (no auth needed).',
        },
    ],
    motion: [
        {
            bucket: 'open-source',
            category: 'motion',
            name: 'GSAP 3.13+ Full Suite + @gsap/react (All 24 Plugins Free)',
            usage: 'ScrollTrigger, ScrollSmoother, ScrollTo, SplitText 3.13 (mask/autoSplit/onSplit/aria), DrawSVG, MorphSVG, MotionPath, MotionPathHelper, Flip, Draggable, Inertia, Observer, ScrambleText, TextPlugin, CustomEase, CustomWiggle, CustomBounce, EasePack, Physics2D, PhysicsProps, GSDevTools, PixiPlugin, EaselPlugin, useGSAP. Query via graple_gsap.',
            licenseNote: '100% free for personal & commercial use (GSAP Standard No-Charge License; no competing no-code builder).',
        },
        {
            bucket: 'open-source',
            category: 'motion',
            name: 'Lenis (lenis.darkroom.engineering)',
            usage: 'Smooth scroll (~4KB) driven by a single GSAP ticker (autoRaf: false, lagSmoothing(0)).',
            licenseNote: 'MIT open source.',
        },
        {
            bucket: 'open-source',
            category: 'motion',
            name: 'Motion (motion.dev)',
            usage: 'Declarative React layout animations, shared-element transitions, and tactile gesture micro-interactions.',
            licenseNote: 'MIT open source.',
        },
    ],
    webgl: [
        {
            bucket: 'open-source',
            category: 'webgl',
            name: 'Three.js / React Three Fiber / Drei / OGL',
            usage: 'Custom GLSL shaders, interactive displacement media, MeshDistortMaterial, scroll-linked 3D scenes (IntersectionObserver-gated).',
            licenseNote: 'MIT open source.',
        },
        {
            bucket: 'open-source',
            category: 'webgl',
            name: 'Spline Runtime (@splinetool/react-spline)',
            usage: 'Interactive visual 3D hero scenes exported directly into React components.',
            licenseNote: 'Free runtime (verify asset export license).',
        },
    ],
    assets3d: [
        {
            bucket: 'open-source',
            category: '3d-assets',
            name: 'Poly Haven (polyhaven.com)',
            usage: 'High-performance HDRI lighting environments, PBR textures, and .gltf/.glb 3D models.',
            licenseNote: '100% CC0 public domain — commercial safe, no attribution needed.',
        },
        {
            bucket: 'open-source',
            category: '3d-assets',
            name: 'Kenney.nl + Sketchfab (CC0 filter)',
            usage: 'Lightweight CC0 3D models, UI sound effects, and web-ready geometry.',
            licenseNote: 'CC0 public domain (verify filter on Sketchfab).',
        },
    ],
    icons: [
        {
            bucket: 'open-source',
            category: 'icons',
            name: 'Iconify (Phosphor / Lucide / Tabler / Remix)',
            usage: 'Crisp single-weight SVG icons matching stroke weight across the UI — never Unicode emojis.',
            licenseNote: 'MIT / Apache-2.0 depending on icon set.',
        },
    ],
    typography: [
        {
            bucket: 'open-source',
            category: 'typography',
            name: 'Google Fonts / Fontsource (OFL)',
            usage: 'Self-hosted open-license display + body + mono pairings with font-display: swap and optical sizing.',
            licenseNote: 'SIL Open Font License.',
        },
    ],
    standards: [
        {
            bucket: 'open-source',
            category: 'standards',
            name: 'Google Chrome Modern Web Guidance CLI',
            usage: 'Zero-auth native web API lookup: npx -y modern-web-guidance@latest search "<query>" (217 guides: dialog, popover, anchor positioning, scroll-driven CSS, view transitions, CWV).',
            licenseNote: 'Apache-2.0 open source (no auth / no API key).',
        },
    ],
};
export function listAllFreeLibraries() {
    return Object.values(OPEN_SOURCE_LIBRARY_MAP).flat();
}
export function routeAssetPlan(params) {
    const openSource = [
        ...OPEN_SOURCE_LIBRARY_MAP.heroAndFooter,
        ...OPEN_SOURCE_LIBRARY_MAP.icons,
        ...OPEN_SOURCE_LIBRARY_MAP.typography,
        ...OPEN_SOURCE_LIBRARY_MAP.standards,
    ];
    if (params.needsScrollMotion !== false) {
        openSource.push(...OPEN_SOURCE_LIBRARY_MAP.motion);
    }
    if (params.needsWebgl) {
        openSource.push(...OPEN_SOURCE_LIBRARY_MAP.webgl, ...OPEN_SOURCE_LIBRARY_MAP.assets3d);
    }
    const extractedMath = [
        {
            bucket: 'extracted-math',
            category: 'layout',
            name: 'Fluid clamp() type ramp & vertical section cadence',
            usage: 'Measured ratios and breakpoints from human-winner vault references.',
            licenseNote: 'Factual measurements — safe to reuse everywhere.',
        },
        {
            bucket: 'extracted-math',
            category: 'motion',
            name: 'Easing curves, durations & scroll-coupling velocity ratios',
            usage: 'Normalized parallax-lag / parallax-lead / pinned-track / viewport-scrub curves.',
            licenseNote: 'Mathematical curves — safe to reimplement cleanly.',
        },
    ];
    const lockedReferenceWarnings = [];
    for (const warn of params.licensedWarnings || []) {
        lockedReferenceWarnings.push({
            bucket: 'locked-reference',
            category: 'font',
            name: warn,
            usage: `Proprietary font warning detected alongside ${params.displayFont || 'display'} / ${params.bodyFont || 'body'}.`,
            licenseNote: 'Do NOT hotlink or copy binary. Swap for an open-license SIL OFL equivalent.',
        });
    }
    return { openSource, extractedMath, lockedReferenceWarnings };
}
