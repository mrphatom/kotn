export const GSAP_CATALOGUE_VERSION = '3.13+ (100% Free Standard No-Charge License)';
export const GSAP_PLUGINS = [
    // ==================== SCROLL ====================
    {
        id: 'scroll-trigger',
        name: 'ScrollTrigger',
        category: 'scroll',
        importPath: "import { ScrollTrigger } from 'gsap/ScrollTrigger';",
        registerName: 'ScrollTrigger',
        summary: 'Triggers, scrubs, pins, snaps, and coordinates animations directly with scroll position.',
        keyApis: ['trigger', 'start', 'end', 'scrub', 'pin', 'pinSpacing', 'snap', 'toggleActions', 'once', 'invalidateOnRefresh', 'ScrollTrigger.refresh()', 'ScrollTrigger.batch()', 'ScrollTrigger.create()', 'ScrollTrigger.matchMedia()'],
        whenToUse: 'Parallax layers, pinned narrative tracks, scrubbed media reveals, chapter progress bars, staggered batch entrances.',
        gotchas: [
            'Never nest pin or position: sticky inside an overflow: hidden ancestor — use overflow-x: clip.',
            'Call ScrollTrigger.refresh() after custom fonts, lazy images, or dynamic layout heights settle.',
            'When using Lenis, sync via lenis.on("scroll", ScrollTrigger.update) and gsap.ticker with autoRaf: false.',
            'Use invalidateOnRefresh: true for viewport-relative x/y calculations.',
        ],
        recipe: `gsap.registerPlugin(ScrollTrigger);
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  gsap.to('.hero-media', {
    yPercent: 14,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.9, invalidateOnRefresh: true }
  });
});`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/ScrollTrigger/',
        licenseNote: 'Free for commercial use (Standard No-Charge License).',
    },
    {
        id: 'scroll-smoother',
        name: 'ScrollSmoother',
        category: 'scroll',
        importPath: "import { ScrollSmoother } from 'gsap/ScrollSmoother';",
        registerName: 'ScrollSmoother',
        summary: 'Native-scroll smooth momentum engine by GSAP with built-in data-speed and data-lag parallax effects.',
        keyApis: ['ScrollSmoother.create({ smooth, effects, smoothTouch, normalizeScroll })', 'smoother.effects(targets, { speed, lag })', 'smoother.scrollTo()', 'smoother.paused()', 'data-speed="auto|0.5|1.2"', 'data-lag="0.2"'],
        whenToUse: 'Sites using native GSAP ecosystem exclusively where you want smooth scroll + declarative parallax without Lenis.',
        gotchas: [
            'Requires #smooth-wrapper > #smooth-content DOM structure; place position: fixed elements OUTSIDE #smooth-content.',
            'Do NOT run Lenis and ScrollSmoother at the same time — pick one smooth scroller per app.',
            'Requires ScrollTrigger to be registered first.',
        ],
        recipe: `gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
const smoother = ScrollSmoother.create({
  wrapper: '#smooth-wrapper',
  content: '#smooth-content',
  smooth: 1,
  effects: true,
  smoothTouch: 0.1
});
// HTML: <div style="overflow:clip"><img src="..." data-speed="auto" /></div>`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/ScrollSmoother/',
        licenseNote: 'Free for commercial use since GSAP 3.13 (Standard No-Charge License).',
    },
    {
        id: 'scroll-to',
        name: 'ScrollToPlugin',
        category: 'scroll',
        importPath: "import { ScrollToPlugin } from 'gsap/ScrollToPlugin';",
        registerName: 'ScrollToPlugin',
        summary: 'Smoothly scrolls window or any scrollable container to an element, pixel offset, or "max".',
        keyApis: ['scrollTo: { y, x, offsetY, autoKill }', 'window', 'selector'],
        whenToUse: 'Anchor nav links, back-to-top buttons, chapter jump buttons, horizontal gallery scroll navigation.',
        gotchas: ['Set autoKill: true so user wheel/touch immediately interrupts scripted scrolling.'],
        recipe: `gsap.registerPlugin(ScrollToPlugin);
gsap.to(window, { duration: 0.9, scrollTo: { y: '#fleet', offsetY: 72, autoKill: true }, ease: 'power3.inOut' });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/ScrollToPlugin/',
        licenseNote: 'Free for commercial use.',
    },
    // ==================== SVG ====================
    {
        id: 'draw-svg',
        name: 'DrawSVGPlugin',
        category: 'svg',
        importPath: "import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';",
        registerName: 'DrawSVGPlugin',
        summary: 'Progressively reveals or hides SVG path strokes by animating stroke-dashoffset and stroke-dasharray cleanly across browsers.',
        keyApis: ['drawSVG: "0%"', 'drawSVG: "0% 100%"', 'drawSVG: "20% 80%"', 'DrawSVGPlugin.getLength(el)'],
        whenToUse: 'Checkmark draws, route line animations, architectural blueprint traces, signature marks, timeline connectors.',
        gotchas: ['Only works on SVG stroke elements (<path>, <line>, <polyline>, <polygon>, <rect>, <circle>, <ellipse>) with a visible stroke.'],
        recipe: `gsap.registerPlugin(DrawSVGPlugin);
gsap.from('.route-path', { drawSVG: '0%', duration: 1.4, ease: 'power2.inOut', scrollTrigger: { trigger: '.route-map', start: 'top 75%' } });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/DrawSVGPlugin/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'morph-svg',
        name: 'MorphSVGPlugin',
        category: 'svg',
        importPath: "import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';",
        registerName: 'MorphSVGPlugin',
        summary: 'Morphs any SVG shape into any other SVG shape regardless of point count.',
        keyApis: ['morphSVG: "#target"', 'morphSVG: { shape, shapeIndex, type: "rotational" }', 'MorphSVGPlugin.convertToPath()'],
        whenToUse: 'Logo mark morphs, blob/liquid SVG transitions, icon state morphs (play <-> pause, menu <-> close).',
        gotchas: ['Use MorphSVGPlugin.convertToPath("circle, rect, polygon") when morphing non-<path> primitives.'],
        recipe: `gsap.registerPlugin(MorphSVGPlugin);
gsap.to('#shape-a', { morphSVG: '#shape-b', duration: 0.8, ease: 'power3.inOut' });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/MorphSVGPlugin/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'motion-path',
        name: 'MotionPathPlugin',
        category: 'svg',
        importPath: "import { MotionPathPlugin } from 'gsap/MotionPathPlugin';",
        registerName: 'MotionPathPlugin',
        summary: 'Animates DOM or SVG elements along any SVG path or array of curve coordinates with optional auto-rotation.',
        keyApis: ['motionPath: { path, align, alignOrigin, autoRotate, start, end, curviness }', 'MotionPathPlugin.getRawPath()', 'MotionPathPlugin.convertCoordinates()'],
        whenToUse: 'Flight paths for aviation sites, scroll-driven camera/object rails, orbital diagrams, curved badge tracks.',
        gotchas: ['Set align: "#path" and alignOrigin: [0.5, 0.5] so the element centers directly on the curve.'],
        recipe: `gsap.registerPlugin(MotionPathPlugin);
gsap.to('.jet-marker', {
  motionPath: { path: '#flight-arc', align: '#flight-arc', alignOrigin: [0.5, 0.5], autoRotate: true },
  ease: 'none',
  scrollTrigger: { trigger: '.route-section', start: 'top 70%', end: 'bottom 30%', scrub: 1 }
});`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/MotionPathPlugin/',
        licenseNote: 'Free for commercial use.',
    },
    {
        id: 'motion-path-helper',
        name: 'MotionPathHelper',
        category: 'svg',
        importPath: "import { MotionPathHelper } from 'gsap/MotionPathHelper';",
        registerName: 'MotionPathHelper',
        summary: 'Interactive in-browser curve editor to visually author and copy SVG motion paths.',
        keyApis: ['MotionPathHelper.create(target, vars)', 'MotionPathHelper.editPath(path)'],
        whenToUse: 'Development-only authoring tool for tuning complex MotionPath curves.',
        gotchas: ['Strip MotionPathHelper from production bundles after copying the finalized path data.'],
        recipe: `gsap.registerPlugin(MotionPathPlugin, MotionPathHelper);
MotionPathHelper.create('.jet-marker'); // dev only`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/MotionPathHelper/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    // ==================== UI & INTERACTION ====================
    {
        id: 'flip',
        name: 'Flip',
        category: 'ui-interaction',
        importPath: "import { Flip } from 'gsap/Flip';",
        registerName: 'Flip',
        summary: 'First-Last-Invert-Play layout engine that smoothly animates elements across DOM reparenting, grid/list switches, filters, and expanded states.',
        keyApis: ['Flip.getState(targets, { props })', 'Flip.from(state, { duration, ease, absolute, scale, stagger, simple, nested, onEnter, onLeave })', 'Flip.to(state, vars)', 'Flip.fit(el, dest, vars)', 'Flip.batch()'],
        whenToUse: 'Filterable grids, shared-element card expansions, tab indicator hand-offs, gallery lightbox morphs, reordering.',
        gotchas: [
            'Always use absolute: true when animating elements inside Flex/Grid containers so siblings do not jump.',
            'Use scale: true for crisp 60fps resizing via scaleX/scaleY instead of animating width/height.',
        ],
        recipe: `gsap.registerPlugin(Flip);
const state = Flip.getState('.filter-card, .tab-indicator');
// Apply DOM / class / filter change here
Flip.from(state, { duration: 0.55, ease: 'power3.inOut', absolute: true, scale: true, stagger: 0.03 });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/Flip/',
        licenseNote: 'Free for commercial use.',
    },
    {
        id: 'draggable',
        name: 'Draggable',
        category: 'ui-interaction',
        importPath: "import { Draggable } from 'gsap/Draggable';",
        registerName: 'Draggable',
        summary: 'Makes any DOM/SVG element draggable, spinnable, or throwable with bounds, snapping, touch, and keyboard-safe click detection.',
        keyApis: ['Draggable.create(target, { type: "x,y|x|y|rotation", bounds, edgeResistance, inertia, snap, liveSnap, dragClickables, onDrag, onThrowUpdate })'],
        whenToUse: 'Horizontal card rails, rotary dials, draggable comparison sliders, interactive decks, knob controls.',
        gotchas: ['Pair with InertiaPlugin for natural throw momentum and snap deceleration.'],
        recipe: `gsap.registerPlugin(Draggable, InertiaPlugin);
Draggable.create('.rail-track', { type: 'x', bounds: '.rail-wrapper', inertia: true, edgeResistance: 0.85, cursor: 'grab' });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/Draggable/',
        licenseNote: 'Free for commercial use.',
    },
    {
        id: 'inertia',
        name: 'InertiaPlugin',
        category: 'ui-interaction',
        importPath: "import { InertiaPlugin } from 'gsap/InertiaPlugin';",
        registerName: 'InertiaPlugin',
        summary: 'Tracks live velocity of any property and glides smoothly to a stop with optional snap targets and min/max bounds.',
        keyApis: ['InertiaPlugin.track(target, props)', 'inertia: { x: { velocity, min, max, end } }', 'InertiaPlugin.getVelocity()'],
        whenToUse: 'Momentum throws after Draggable release, swipe carousels, physics-driven object flicks.',
        gotchas: ['Register InertiaPlugin alongside Draggable for inertia: true to activate.'],
        recipe: `gsap.registerPlugin(InertiaPlugin);
gsap.to('.card', { inertia: { x: { velocity: 650, min: -400, max: 0, end: (v) => Math.round(v / 200) * 200 } } });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/InertiaPlugin/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'observer',
        name: 'Observer',
        category: 'ui-interaction',
        importPath: "import { Observer } from 'gsap/Observer';",
        registerName: 'Observer',
        summary: 'Unifies wheel, touch, pointer, and scroll inputs into normalized directional callbacks with delta and velocity data.',
        keyApis: ['Observer.create({ target, type: "wheel,touch,pointer,scroll", wheelSpeed, tolerance, preventDefault, onUp, onDown, onLeft, onRight, onChange, onDrag })'],
        whenToUse: 'Full-page chapter decks, gesture-driven carousels, swipe-to-reveal rows, custom scroll-velocity shader inputs.',
        gotchas: ['Set tolerance (e.g. 10) to avoid trackpad micro-jitter firing directional callbacks repeatedly.'],
        recipe: `gsap.registerPlugin(Observer);
Observer.create({
  target: window,
  type: 'wheel,touch,pointer',
  wheelSpeed: -1,
  tolerance: 10,
  onUp: () => nextSlide(),
  onDown: () => prevSlide()
});`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/Observer/',
        licenseNote: 'Free for commercial use.',
    },
    // ==================== TEXT ====================
    {
        id: 'split-text',
        name: 'SplitText',
        category: 'text',
        importPath: "import { SplitText } from 'gsap/SplitText';",
        registerName: 'SplitText',
        summary: 'Rewritten in GSAP 3.13: splits text into lines, words, and chars with built-in overflow-clip masking, responsive autoSplit, ARIA accessibility, and clean revert.',
        keyApis: ['SplitText.create(target, { type: "lines,words,chars", mask: "lines|words|chars", autoSplit, onSplit, linesClass, aria })', 'split.masks', 'split.lines', 'split.words', 'split.chars', 'split.revert()'],
        whenToUse: 'Rising-lines masked headline reveals, staggered editorial copy, character kinetic intros.',
        gotchas: [
            'Always prefer GSAP 3.13+ mask: "lines" + autoSplit: true and return the tween from onSplit() so font loads/resizes never break line wraps.',
            'SplitText 3.13 automatically injects aria-label on the parent and aria-hidden="true" on split nodes.',
            'Call split.revert() on unmount (or rely on useGSAP/gsap.context cleanup).',
        ],
        recipe: `gsap.registerPlugin(SplitText);
SplitText.create('.hero-title', {
  type: 'lines',
  mask: 'lines',
  autoSplit: true,
  onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 0.85, ease: 'power4.out', stagger: 0.08 })
});`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/SplitText/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'scramble-text',
        name: 'ScrambleTextPlugin',
        category: 'text',
        importPath: "import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';",
        registerName: 'ScrambleTextPlugin',
        summary: 'Scrambles characters smoothly through a glyph set before resolving into the target text.',
        keyApis: ['scrambleText: { text, chars, revealDelay, speed, rightToLeft, tweenLength }'],
        whenToUse: 'Devtools, Web3, technical telemetry headings, hover state decoding cues.',
        gotchas: ['Pair with monospace tabular-nums so layout width never jitters while glyphs scramble. Keep duration <= 0.8s.'],
        recipe: `gsap.registerPlugin(ScrambleTextPlugin);
gsap.to('.status-label', { duration: 0.65, scrambleText: { text: 'READY', chars: '01ABCDEF', speed: 0.6 } });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/ScrambleTextPlugin/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'text-plugin',
        name: 'TextPlugin',
        category: 'text',
        importPath: "import { TextPlugin } from 'gsap/TextPlugin';",
        registerName: 'TextPlugin',
        summary: 'Progressively types or replaces text content inside an element character-by-character or word-by-word.',
        keyApis: ['text: { value, delimiter, speed, padSpace, type: "diff" }'],
        whenToUse: 'Terminal command demos, button state swaps, dynamic narrative captions.',
        gotchas: ['Use delimiter: " " for word-by-word swaps; keep primary hero H1 readable immediately without waiting for typing.'],
        recipe: `gsap.registerPlugin(TextPlugin);
gsap.to('.cli-cmd', { duration: 0.9, text: 'graple verify http://localhost:3000', ease: 'none' });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/TextPlugin/',
        licenseNote: 'Free for commercial use.',
    },
    // ==================== EASING ====================
    {
        id: 'custom-ease',
        name: 'CustomEase',
        category: 'easing',
        importPath: "import { CustomEase } from 'gsap/CustomEase';",
        registerName: 'CustomEase',
        summary: 'Creates any arbitrary easing curve from an SVG path string or cubic-bezier points.',
        keyApis: ['CustomEase.create(name, svgPathOrBezier)', 'CustomEase.getSVGData()'],
        whenToUse: 'Signature brand motion feel across every tween and timeline on an award-level site.',
        gotchas: ['Register once at app boot and reference by string ID (e.g. ease: "brandOut") inside gsap.defaults().'],
        recipe: `gsap.registerPlugin(CustomEase);
CustomEase.create('expoSnappy', 'M0,0 C0.16,1 0.3,1 1,1');
gsap.defaults({ ease: 'expoSnappy', duration: 0.8 });`,
        docsUrl: 'https://gsap.com/docs/v3/Eases/CustomEase/',
        licenseNote: 'Free for commercial use.',
    },
    {
        id: 'custom-wiggle',
        name: 'CustomWiggle',
        category: 'easing',
        importPath: "import { CustomWiggle } from 'gsap/CustomWiggle';",
        registerName: 'CustomWiggle',
        summary: 'Generates realistic damped wiggle/shake easing curves (ideal for error states or playful impulses).',
        keyApis: ['CustomWiggle.create(name, { wiggles, type: "easeOut|anticipate|random|uniform" })'],
        whenToUse: 'Damped invalid-form shake cues, subtle playful notifications.',
        gotchas: ['Requires CustomEase registered first.'],
        recipe: `gsap.registerPlugin(CustomEase, CustomWiggle);
CustomWiggle.create('errorShake', { wiggles: 5, type: 'easeOut' });
gsap.fromTo('.input-err', { x: 0 }, { x: 6, duration: 0.45, ease: 'errorShake' });`,
        docsUrl: 'https://gsap.com/docs/v3/Eases/CustomWiggle/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'custom-bounce',
        name: 'CustomBounce',
        category: 'easing',
        importPath: "import { CustomBounce } from 'gsap/CustomBounce';",
        registerName: 'CustomBounce',
        summary: 'Creates tunable bounce curves with optional synchronized squash-and-stretch ease output.',
        keyApis: ['CustomBounce.create(name, { strength, squash, endAtStart })'],
        whenToUse: 'Playful physical drops/landings (avoid on routine enterprise UI transitions).',
        gotchas: ['Requires CustomEase registered first; reserve bounce for genuine physical metaphors.'],
        recipe: `gsap.registerPlugin(CustomEase, CustomBounce);
CustomBounce.create('softDrop', { strength: 0.45, squash: 2 });`,
        docsUrl: 'https://gsap.com/docs/v3/Eases/CustomBounce/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'ease-pack',
        name: 'EasePack',
        category: 'easing',
        importPath: "import { RoughEase, SlowMo, ExpoScaleEase } from 'gsap/EasePack';",
        registerName: 'RoughEase, SlowMo, ExpoScaleEase',
        summary: 'Adds specialized eases: ExpoScaleEase (visually uniform exponential zoom), SlowMo (slow-motion middle), RoughEase (jitter/flicker).',
        keyApis: ['ExpoScaleEase.config(startScale, endScale, ease)', 'SlowMo.config(linearRatio, power, yoyoMode)', 'RoughEase.config(...)'],
        whenToUse: 'Hero zoom flythroughs (ExpoScaleEase avoids awkward acceleration on large scale jumps 0.5 -> 5).',
        gotchas: ['Always use ExpoScaleEase for dramatic portal/flythrough scale transitions so perceived velocity stays even.'],
        recipe: `gsap.registerPlugin(ExpoScaleEase);
gsap.fromTo('.portal-img', { scale: 0.6 }, { scale: 4.5, ease: 'expoScale(0.6, 4.5)', scrollTrigger: { scrub: 1 } });`,
        docsUrl: 'https://gsap.com/docs/v3/Eases/ExpoScaleEase/',
        licenseNote: 'Free for commercial use.',
    },
    // ==================== PHYSICS ====================
    {
        id: 'physics-2d',
        name: 'Physics2DPlugin',
        category: 'physics',
        importPath: "import { Physics2DPlugin } from 'gsap/Physics2DPlugin';",
        registerName: 'Physics2DPlugin',
        summary: 'Simulates 2D velocity, angle, gravity, acceleration, and friction directly on GSAP tweens.',
        keyApis: ['physics2D: { velocity, angle, gravity, acceleration, friction }'],
        whenToUse: 'Restrained confetti bursts, sparks, floating debris, kinetic celebration accents.',
        gotchas: ['Gate behind prefers-reduced-motion and clean up spawned DOM nodes onComplete.'],
        recipe: `gsap.registerPlugin(Physics2DPlugin);
gsap.to('.spark', { duration: 1.1, physics2D: { velocity: 'random(180, 420)', angle: 'random(-120, -60)', gravity: 520 }, opacity: 0 });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/Physics2DPlugin/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'physics-props',
        name: 'PhysicsPropsPlugin',
        category: 'physics',
        importPath: "import { PhysicsPropsPlugin } from 'gsap/PhysicsPropsPlugin';",
        registerName: 'PhysicsPropsPlugin',
        summary: 'Applies velocity, acceleration, and friction physics to ANY numeric property on DOM or JS objects.',
        keyApis: ['physicsProps: { x: { velocity, friction }, rotation: { velocity, acceleration } }'],
        whenToUse: 'Spinning dials, momentum counters, Three.js mesh property coasting.',
        gotchas: ['Works directly on WebGL uniform/rotation objects as well as DOM elements.'],
        recipe: `gsap.registerPlugin(PhysicsPropsPlugin);
gsap.to(mesh.rotation, { duration: 2, physicsProps: { y: { velocity: 3.2, friction: 0.25 } } });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/PhysicsPropsPlugin/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    // ==================== DEVTOOLS & CANVAS ====================
    {
        id: 'gs-dev-tools',
        name: 'GSDevTools',
        category: 'devtools-canvas',
        importPath: "import { GSDevTools } from 'gsap/GSDevTools';",
        registerName: 'GSDevTools',
        summary: 'Visual scrub/pause/loop timeline controller overlay for debugging complex GSAP choreography.',
        keyApis: ['GSDevTools.create({ animation, globalSync, minimal, keyboard })'],
        whenToUse: 'Development tuning of multi-beat hero timelines and ScrollTrigger sequences.',
        gotchas: ['Remove or guard behind process.env.NODE_ENV !== "production" before deploying.'],
        recipe: `gsap.registerPlugin(GSDevTools);
GSDevTools.create({ animation: masterTl }); // dev only`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/GSDevTools/',
        licenseNote: 'Free for commercial use since GSAP 3.13.',
    },
    {
        id: 'pixi-plugin',
        name: 'PixiPlugin',
        category: 'devtools-canvas',
        importPath: "import { PixiPlugin } from 'gsap/PixiPlugin';",
        registerName: 'PixiPlugin',
        summary: 'Simplifies animating PixiJS display objects (tint, colorMatrixFilter, blur, scale, rotation in degrees).',
        keyApis: ['pixi: { tint, brightness, saturation, blur, scale, rotation }'],
        whenToUse: '2D WebGL particle/displacement galleries built on PixiJS.',
        gotchas: ['Call PixiPlugin.registerPIXI(PIXI) if using bundled ES modules.'],
        recipe: `gsap.registerPlugin(PixiPlugin);
gsap.to(sprite, { duration: 0.6, pixi: { scale: 1.08, brightness: 1.15 } });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/PixiPlugin/',
        licenseNote: 'Free for commercial use.',
    },
    {
        id: 'easel-plugin',
        name: 'EaselPlugin',
        category: 'devtools-canvas',
        importPath: "import { EaselPlugin } from 'gsap/EaselPlugin';",
        registerName: 'EaselPlugin',
        summary: 'Adapts GSAP for EaselJS/CreateJS canvas objects (color filters, tint, exposure).',
        keyApis: ['easel: { tint, tintAmount, exposure, saturation }'],
        whenToUse: 'Legacy/canvas projects powered by EaselJS.',
        gotchas: ['Prefer Three.js / R3F / PixiJS for new WebGL builds.'],
        recipe: `gsap.registerPlugin(EaselPlugin);
gsap.to(shape, { easel: { tint: '#ff0000', tintAmount: 0.5 } });`,
        docsUrl: 'https://gsap.com/docs/v3/Plugins/EaselPlugin/',
        licenseNote: 'Free for commercial use.',
    },
    // ==================== REACT ====================
    {
        id: 'use-gsap',
        name: '@gsap/react (useGSAP)',
        category: 'react',
        importPath: "import { useGSAP } from '@gsap/react';",
        registerName: 'useGSAP',
        summary: 'Official React/Next.js hook replacing useEffect for GSAP — auto-scopes selectors to a container ref, handles React 18/19 StrictMode cleanly, and auto-reverts all tweens/ScrollTriggers on unmount.',
        keyApis: ['useGSAP(() => {}, { scope: containerRef, dependencies: [], revertOnUpdate })', 'contextSafe(handler)'],
        whenToUse: 'Every single React / Next.js component that initializes GSAP, ScrollTrigger, SplitText, or Flip.',
        gotchas: ['Wrap click/hover handlers that create GSAP tweens in contextSafe() so they revert cleanly on unmount.'],
        recipe: `gsap.registerPlugin(useGSAP, ScrollTrigger);
const { contextSafe } = useGSAP(() => {
  gsap.from('.item', { y: 32, opacity: 0, stagger: 0.06, ease: 'power3.out' });
}, { scope: containerRef });`,
        docsUrl: 'https://gsap.com/resources/React/',
        licenseNote: 'MIT / Free official React adapter.',
    },
];
export const GSAP_CORE_METHODS = [
    { name: 'gsap.to()', group: 'tween', signature: 'gsap.to(targets, vars)', summary: 'Animates from current state to target values.', whenToUse: 'Standard state/scroll/hover transitions.' },
    { name: 'gsap.from()', group: 'tween', signature: 'gsap.from(targets, vars)', summary: 'Animates from given values into current natural layout.', whenToUse: 'Entrance reveals.' },
    { name: 'gsap.fromTo()', group: 'tween', signature: 'gsap.fromTo(targets, fromVars, toVars)', summary: 'Explicit start and end states.', whenToUse: 'Deterministic scrubbed animations & repeats.' },
    { name: 'gsap.set()', group: 'tween', signature: 'gsap.set(targets, vars)', summary: 'Instant zero-duration property assignment.', whenToUse: 'Initial pre-reveal states without FOUC.' },
    { name: 'gsap.timeline()', group: 'timeline', signature: 'gsap.timeline(vars)', summary: 'Sequencing container with labels, offsets ("<", "-=0.2"), and nested timelines.', whenToUse: 'Multi-beat hero intros & pinned chapter sequences.' },
    { name: 'gsap.context()', group: 'lifecycle', signature: 'gsap.context(fn, scope)', summary: 'Collects all animations/ScrollTriggers inside scope for one-call ctx.revert().', whenToUse: 'Vanilla/Vue/Svelte/React cleanup.' },
    { name: 'gsap.matchMedia()', group: 'lifecycle', signature: 'mm.add(query, fn)', summary: 'Responsive & prefers-reduced-motion scoped animation blocks with auto-revert.', whenToUse: 'Every scroll/motion build (mobile vs desktop + reduced-motion).' },
    { name: 'gsap.quickTo()', group: 'perf', signature: 'gsap.quickTo(target, prop, vars)', summary: 'Ultra-fast reusable tween function for single numeric property.', whenToUse: 'Custom cursors, magnetic buttons, pointer parallax.' },
    { name: 'gsap.quickSetter()', group: 'perf', signature: 'gsap.quickSetter(target, prop, unit)', summary: 'Ultra-fast direct property writer (50-250% faster than gsap.set).', whenToUse: 'Per-frame rAF / WebGL uniform / pointer loops.' },
    { name: 'gsap.registerEffect()', group: 'perf', signature: 'gsap.registerEffect({ name, effect, defaults, extendTimeline })', summary: 'Registers reusable named animations callable on timelines.', whenToUse: 'Design-system motion tokens (e.g. tl.risingLines(".h1")).' },
    { name: 'gsap.defaults()', group: 'global', signature: 'gsap.defaults(vars)', summary: 'Sets global fallback duration/ease for all new tweens.', whenToUse: 'Unifying motion rhythm once at app boot.' },
    { name: 'gsap.ticker', group: 'global', signature: 'gsap.ticker.add(fn) / lagSmoothing(0)', summary: 'Single rAF heartbeat syncing GSAP with Lenis and Three.js.', whenToUse: 'Lenis + ScrollTrigger + WebGL frame sync.' },
    { name: 'gsap.utils.clamp()', group: 'utils', signature: 'clamp(min, max, val?)', summary: 'Constrains values to a range.', whenToUse: 'Scroll progress, pointer tilt bounds.' },
    { name: 'gsap.utils.mapRange()', group: 'utils', signature: 'mapRange(inMin, inMax, outMin, outMax, val?)', summary: 'Maps value from one range to another.', whenToUse: 'Scroll position -> shader uniform / rotation.' },
    { name: 'gsap.utils.interpolate()', group: 'utils', signature: 'interpolate(start, end, progress?)', summary: 'Smoothly blends numbers, colors, strings, or objects.', whenToUse: 'Dynamic color/value scrubs.' },
    { name: 'gsap.utils.snap()', group: 'utils', signature: 'snap(snapIncrementOrArray, val?)', summary: 'Snaps values to nearest step or target array.', whenToUse: 'Carousel detents, rotary dials.' },
    { name: 'gsap.utils.wrap()', group: 'utils', signature: 'wrap(min, max, val?)', summary: 'Loops values seamlessly inside a range.', whenToUse: 'Infinite marquees and circular galleries.' },
    { name: 'gsap.utils.toArray()', group: 'utils', signature: 'toArray(targets, scope?)', summary: 'Converts selector/NodeList into a clean JS Array.', whenToUse: 'Iterating sections to attach per-element ScrollTriggers.' },
    { name: 'gsap.utils.selector()', group: 'utils', signature: 'selector(scope)', summary: 'Returns a scoped query helper bound to a container ref.', whenToUse: 'Component-safe DOM selection.' },
    { name: 'gsap.utils.random()', group: 'utils', signature: 'random(min, max, snap?, returnFn?)', summary: 'Generates deterministic/random values or picks from array.', whenToUse: 'Organic particle scatter and staggers.' },
];
export const GSAP_LENIS_CANONICAL_SYNC = `import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Single rAF driver: Lenis autoRaf MUST be false
const lenis = new Lenis({ autoRaf: false, lerp: 0.09, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);`;
export function listGsapCatalogue(category) {
    const plugins = category ? GSAP_PLUGINS.filter((p) => p.category === category) : GSAP_PLUGINS;
    return {
        version: GSAP_CATALOGUE_VERSION,
        totalPlugins: GSAP_PLUGINS.length,
        filteredCount: plugins.length,
        categories: ['scroll', 'svg', 'ui-interaction', 'text', 'easing', 'physics', 'devtools-canvas', 'react'],
        plugins,
        coreMethods: category ? [] : GSAP_CORE_METHODS,
        lenisSyncRecipe: GSAP_LENIS_CANONICAL_SYNC,
    };
}
export function searchGsapPlugin(query) {
    const q = query.trim().toLowerCase();
    if (!q)
        return GSAP_PLUGINS;
    return GSAP_PLUGINS.filter((p) => {
        const hay = `${p.id} ${p.name} ${p.category} ${p.summary} ${p.whenToUse} ${p.keyApis.join(' ')}`.toLowerCase();
        return hay.includes(q);
    });
}
export function recommendGsapStackForVertical(category) {
    const map = {
        hospitality: ['scroll-trigger', 'split-text', 'motion-path', 'custom-ease', 'use-gsap'],
        'real-estate': ['scroll-trigger', 'split-text', 'flip', 'custom-ease', 'use-gsap'],
        studio: ['scroll-trigger', 'split-text', 'observer', 'flip', 'custom-ease', 'use-gsap'],
        portfolio: ['scroll-trigger', 'split-text', 'flip', 'draggable', 'inertia', 'use-gsap'],
        ecommerce: ['scroll-trigger', 'flip', 'draggable', 'inertia', 'split-text', 'use-gsap'],
        food: ['scroll-trigger', 'split-text', 'draw-svg', 'custom-ease', 'use-gsap'],
        devtools: ['scroll-trigger', 'scramble-text', 'text-plugin', 'flip', 'use-gsap'],
        web3: ['scroll-trigger', 'scramble-text', 'observer', 'physics-props', 'use-gsap'],
        ai: ['scroll-trigger', 'scramble-text', 'flip', 'split-text', 'use-gsap'],
        fintech: ['scroll-trigger', 'draw-svg', 'flip', 'split-text', 'use-gsap'],
        editorial: ['scroll-trigger', 'split-text', 'draw-svg', 'ease-pack', 'use-gsap'],
    };
    return map[category] || ['scroll-trigger', 'split-text', 'flip', 'custom-ease', 'use-gsap'];
}
