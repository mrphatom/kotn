export interface CraftEffectPattern {
  id: string;
  name: string;
  category: 'scroll' | 'cursor' | 'shader' | 'transition' | 'typography' | 'interaction' | 'layout';
  source: string;
  whenToUse: string;
  implementationHint: string;
  compositorSafe: boolean;
}

export interface CraftDesignPrinciple {
  id: string;
  rule: string;
  verticals: string[];
  source: string;
  antiSlopBefore: string;
  craftAfter: string;
}

/**
 * Distilled from user-supplied motion/UI training videos:
 * - @SMARTDUKE_TECHNOLOGIES ("10 website effects that don't feel like AI slop")
 * - @ARSHAN.ADILI ("10 website effects AI won't add unless you ASK (Part 3)")
 */
export const CRAFT_EFFECT_PATTERNS: CraftEffectPattern[] = [
  { id: 'fx-liquid-cursor-reveal', name: 'Liquid Cursor Reveal', category: 'cursor', source: 'video:smartduke', whenToUse: 'Hero or studio showcase with high-contrast typography over hidden texture/halftone layer.', implementationHint: 'Track pointer with smoothed lerp and reveal second layer via SVG mask or radial clip-path / WebGL displacement.', compositorSafe: true },
  { id: 'fx-particle-assembly', name: 'Particle Assembly', category: 'shader', source: 'video:smartduke', whenToUse: 'AI, biotech, science, or frontier tech hero centerpiece.', implementationHint: 'Three.js InstancedMesh or Points buffer morphing between noise field and target shape; gate with IntersectionObserver.', compositorSafe: true },
  { id: 'fx-agentic-build', name: 'Live Design-Canvas Build Feel', category: 'interaction', source: 'video:smartduke', whenToUse: 'Creative tools, devtools, and studio portfolios.', implementationHint: 'Interactive handles, live dimension markers, or selectable layer highlights rendered with GPU transforms.', compositorSafe: true },
  { id: 'fx-3d-page-flythrough', name: '3D Page Flythrough', category: 'scroll', source: 'video:smartduke', whenToUse: 'Aviation, travel, architecture, and editorial stories.', implementationHint: 'Pin viewport frame (overflow-clip ancestor) and scrub scale + Z-translation through window/portal cutout.', compositorSafe: true },
  { id: 'fx-object-click-momentum', name: 'Object Click Momentum', category: 'interaction', source: 'video:smartduke', whenToUse: 'Playful DTC, sports, or portfolio focal objects.', implementationHint: 'Apply spring velocity impulse on click/drag with elastic return via GSAP elastic/custom ease.', compositorSafe: true },
  { id: 'fx-hyperspace-tunnel', name: 'Hyperspace Tunnel', category: 'transition', source: 'video:smartduke', whenToUse: 'Dramatic chapter transition on WebGL experiences.', implementationHint: 'Radial streak shader or scaled layered rings synchronized to ScrollTrigger progress.', compositorSafe: true },
  { id: 'fx-3d-product-flip', name: '3D Product Flip', category: 'interaction', source: 'video:smartduke', whenToUse: 'Ecommerce packaging, hardware, or cards where back copy matters.', implementationHint: 'perspective + transform-style: preserve-3d + rotateY(180deg) with backface-visibility: hidden.', compositorSafe: true },
  { id: 'fx-grain-dissolve-reveal', name: 'Grain Dissolve Reveal', category: 'shader', source: 'video:smartduke', whenToUse: 'Fashion, editorial, or film heroes with oversized display type.', implementationHint: 'GLSL noise threshold uniform scrubbed on scroll/load to dissolve media behind solid typography.', compositorSafe: true },
  { id: 'fx-color-flood-transition', name: 'Color Flood Transition', category: 'transition', source: 'video:smartduke', whenToUse: 'Section or route polarity shifts between light and dark chapters.', implementationHint: 'Expand SVG/clip-path circle or full-bleed transform panel from click/scroll origin.', compositorSafe: true },
  { id: 'fx-brushstroke-transition', name: 'Brushstroke / Painterly Mask Reveal', category: 'transition', source: 'video:smartduke', whenToUse: 'Hospitality, culinary, art, and storytelling verticals.', implementationHint: 'Animate SVG mask or WebGL alpha texture across scenic imagery.', compositorSafe: true },
  { id: 'fx-parallax-layers', name: 'Multi-Plane Parallax Layers', category: 'scroll', source: 'video:arshan-adili', whenToUse: 'Hero cutouts (buildings, jets, products) overlapping giant display type.', implementationHint: 'Separate background/midground/foreground translate3d velocity ratios (0.4 / 0.7 / 1.15) via ScrollTrigger scrub.', compositorSafe: true },
  { id: 'fx-scroll-video', name: 'Scroll-Scrubbed Video / Frame Sequence', category: 'scroll', source: 'video:arshan-adili', whenToUse: 'Hardware, aircraft, automotive, and flagship product reveals.', implementationHint: 'Map ScrollTrigger progress directly to video.currentTime or preloaded canvas image sequence.', compositorSafe: true },
  { id: 'fx-link-preview', name: 'Hover Link Preview', category: 'cursor', source: 'video:arshan-adili', whenToUse: 'Project indexes, editorial lists, and navigation drawers.', implementationHint: 'Floating pointer-tracked thumbnail frame revealing on hover with opacity + scale transform.', compositorSafe: true },
  { id: 'fx-rising-lines', name: 'Rising Lines Text Reveal', category: 'typography', source: 'video:arshan-adili', whenToUse: 'Section headlines and editorial statements (instead of generic fade-all).', implementationHint: 'Wrap lines in overflow-hidden masks and animate translateY(105% -> 0%) with tight stagger.', compositorSafe: true },
  { id: 'fx-hero-zoom', name: 'Hero Scale / Zoom Scrub', category: 'scroll', source: 'video:arshan-adili', whenToUse: 'Full-bleed photography or video heroes.', implementationHint: 'Scrub inner media scale(1.12 -> 1.0) inside overflow-clip frame on first viewport scroll.', compositorSafe: true },
  { id: 'fx-circle-reveal', name: 'Circle Aperture Reveal', category: 'scroll', source: 'video:arshan-adili', whenToUse: 'Transitioning into full-bleed imagery or feature chapters.', implementationHint: 'Scrub clip-path: circle(8% -> 140% at 50% 50%) — compositor-safe, zero layout shift.', compositorSafe: true },
  { id: 'fx-film-grain', name: 'Subtle Film Grain Overlay', category: 'shader', source: 'video:arshan-adili', whenToUse: 'Editorial, luxury, food, and dark cinema canvases needing tactile depth.', implementationHint: 'Fixed pointer-events-none SVG feTurbulence or tiled PNG grain at 0.03–0.06 opacity.', compositorSafe: true },
  { id: 'fx-curved-text', name: 'Curved Path Typography', category: 'typography', source: 'video:arshan-adili', whenToUse: 'Stamps, seals, circular route markers, or organic storytelling headers.', implementationHint: 'SVG <textPath> along smooth quadratic/circular path with subtle scroll rotation.', compositorSafe: true },
  { id: 'fx-logo-menu', name: 'Morphing Logo / Compact Menu', category: 'interaction', source: 'video:arshan-adili', whenToUse: 'Minimal portfolios and studio headers avoiding bloated navbars.', implementationHint: 'Single crisp pill/mark expanding into full-height overlay menu via clip-path + staggered links.', compositorSafe: true },
  { id: 'fx-sticky-titles', name: 'Sticky Section Titles', category: 'scroll', source: 'video:arshan-adili', whenToUse: 'Long editorial storytelling, case studies, and feature sequences.', implementationHint: 'position: sticky inside a non-overflow-hidden parent (use overflow-clip on wrappers).', compositorSafe: true },
  { id: 'fx-halftone-texture', name: 'Halftone Print Texture Plane', category: 'shader', source: 'video:charles-unemployed', whenToUse: 'Editorial posters, fashion, food, and studio color blocks needing tactile print warmth over flat solid fills.', implementationHint: 'CSS radial-gradient dot grid or SVG halftone pattern layered at low opacity over a bold solid ground.', compositorSafe: true },
  { id: 'fx-wide-ticket', name: 'Wide Ticket Expansion', category: 'interaction', source: 'video:thedzianis', whenToUse: 'Booking passes, events, flight cards, and pricing tiers.', implementationHint: 'Smoothly expand horizontal aspect/details on hover or focus via transform + grid-template-columns transition.', compositorSafe: true },
  { id: 'fx-plus-to-minus', name: 'Plus-to-Minus Morph Toggle', category: 'interaction', source: 'video:thedzianis', whenToUse: 'Accordions, FAQs, and expandable specification rows.', implementationHint: 'Rotate vertical bar 90deg and fade/scale smoothly in 180ms power2.out instead of swapping icons abruptly.', compositorSafe: true },
  { id: 'fx-drag-cursor', name: 'Contextual Drag Cursor Label', category: 'cursor', source: 'video:thedzianis', whenToUse: 'Horizontal galleries, carousels, and draggable showcases.', implementationHint: 'Pointer-tracked pill cursor morphing to DRAG / VIEW inside overflow-x draggable rails.', compositorSafe: true },
  { id: 'fx-cursor-line', name: 'Hairline Cursor Guide', category: 'cursor', source: 'video:thedzianis', whenToUse: 'Architectural grids, technical tools, and studio indexes.', implementationHint: 'Subtle pointer-synced 1px translate3d axis rule at low opacity.', compositorSafe: true },
  { id: 'fx-line-handoff', name: 'Shared Line Hand-Off Indicator', category: 'interaction', source: 'video:thedzianis', whenToUse: 'Tabs, nav links, and segmented filters.', implementationHint: 'Animate a single shared underline/pill transform between active items instead of blinking borders on/off.', compositorSafe: true },
  { id: 'fx-row-inset', name: 'Tactile Row Inset Shift', category: 'interaction', source: 'video:thedzianis', whenToUse: 'Case study tables, tracklists, and settings lists.', implementationHint: 'On hover, gently indent label via translateX(6px) and tint row surface cleanly.', compositorSafe: true },
  { id: 'fx-dial-step', name: 'Rotary / Detent Dial Step Picker', category: 'interaction', source: 'video:thedzianis', whenToUse: 'Option selectors, massage/tier/intensity pickers, and creative controls.', implementationHint: 'Rotate crisp indicator dot/tick with discrete detent steps and smooth scroll/click snap.', compositorSafe: true },
  { id: 'fx-progress-strip', name: 'Minimal Reading / Scroll Progress Strip', category: 'scroll', source: 'video:thedzianis', whenToUse: 'Long editorial guides, multi-step flows, and case studies.', implementationHint: 'Fixed 2px bar using transform: scaleX(progress) transform-origin: left.', compositorSafe: true },
  { id: 'fx-short-burger', name: 'Short Asymmetric Two-Line Menu', category: 'interaction', source: 'video:thedzianis', whenToUse: 'Minimal headers replacing clunky 3-bar hamburger icons.', implementationHint: 'Two crisp bars of unequal width morphing smoothly into an X on open.', compositorSafe: true },
  { id: 'fx-tilt-to-cursor', name: 'Subtle 3D Tilt to Cursor', category: 'cursor', source: 'video:thedzianis', whenToUse: 'Envelopes, cards, hardware frames, and featured passes.', implementationHint: 'Max ±6deg rotateX/rotateY under perspective(900px) with damped pointer lerp.', compositorSafe: true },
  // From @LEOHARTMAN.AI — 20 High Craft Transitions (6AB20293)
  { id: 'fx-number-pop-in', name: 'Staggered Number Pop-In', category: 'typography', source: 'video:leohartman-20', whenToUse: 'Metrics, pricing figures, and counters landing on viewport enter.', implementationHint: 'Split digits and animate translateY + scale + opacity with 30-50ms per-digit stagger.', compositorSafe: true },
  { id: 'fx-text-state-swap', name: 'Button Text State Swap', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Publish/Save/Copy buttons transitioning between idle, pending, and done.', implementationHint: 'Slide old label up out of overflow-hidden mask while new label enters cleanly; animate width subtly.', compositorSafe: true },
  { id: 'fx-confetti-burst', name: 'Restrained Micro Confetti Burst', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Genuine completion milestones (checkout confirmed, first deploy).', implementationHint: 'Canvas/SVG particle burst <= 900ms using brand accent tokens; disabled under prefers-reduced-motion.', compositorSafe: true },
  { id: 'fx-gooey-plus-reveal', name: 'Gooey Plus Menu Reveal', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Compact floating action buttons expanding secondary quick actions.', implementationHint: 'SVG feGaussianBlur + feColorMatrix alpha-threshold filter over staggered translate3d icon buttons.', compositorSafe: true },
  { id: 'fx-icon-swap', name: 'Smooth Icon Cross-Swap', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Copy-to-check, play-to-pause, sun-to-moon toggles.', implementationHint: 'Rotate + scale + opacity crossfade in 180ms cubic-bezier(0.23, 1, 0.32, 1).', compositorSafe: true },
  { id: 'fx-avatar-group-hover', name: 'Avatar Group Neighbour Lift', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Team strips, collaborators, and stacked attendee clusters.', implementationHint: 'Lift hovered avatar via translateY(-6px) scale(1.06) and gently lift adjacent neighbours (-3px).', compositorSafe: true },
  { id: 'fx-card-stack-hover', name: 'Card Stack Hover Fan', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Stacked case studies, photo decks, and previews.', implementationHint: 'Spread stacked cards using rotate + translateX/Y under GPU transforms.', compositorSafe: true },
  { id: 'fx-error-state-shake', name: 'Damped Error State Shake', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Invalid form submission or rejected input.', implementationHint: 'Horizontal keyframes with decaying amplitude (8px -> -6px -> 4px -> -2px -> 0) and inline error text.', compositorSafe: true },
  { id: 'fx-input-clear-dissolve', name: 'Input Clear With Word Dissolve', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Search bars and filter inputs.', implementationHint: 'Fade/blur out value smoothly via opacity + translateY(-2px) when clearing.', compositorSafe: true },
  { id: 'fx-skeleton-reveal', name: 'Skeleton Loader to Content Reveal', category: 'transition', source: 'video:leohartman-20', whenToUse: 'Async data, images, and dashboards replacing spinner spam.', implementationHint: 'Layout-matched neutral shimmer block crossfading cleanly into resolved content.', compositorSafe: true },
  { id: 'fx-shimmer-text', name: 'Restrained Shimmer Text', category: 'typography', source: 'video:leohartman-20', whenToUse: 'Subtle active-processing status labels (never hero headlines).', implementationHint: 'Animated linear-gradient luminance sweep over muted neutral text.', compositorSafe: true },
  { id: 'fx-organic-edge-glow', name: 'Organic Edge Shimmer', category: 'shader', source: 'video:leohartman-20', whenToUse: 'Single active AI/focus card needing quiet tactile life.', implementationHint: 'Conic-gradient border mask rotating slowly at low opacity; never loud neon blur blobs.', compositorSafe: true },
  { id: 'fx-dropdown-morph', name: 'Dropdown Menu Morph', category: 'transition', source: 'video:leohartman-20', whenToUse: 'Select menus, popovers, and command triggers.', implementationHint: 'Scale + opacity + transform-origin from trigger edge (160ms out, 120ms in).', compositorSafe: true },
  { id: 'fx-toast-open-close', name: 'Asymmetric Toast Open/Close', category: 'transition', source: 'video:leohartman-20', whenToUse: 'Transient confirmation/error notifications.', implementationHint: 'Arrive smoothly (260ms ease-out) and leave faster than arrival (160ms ease-in).', compositorSafe: true },
  { id: 'fx-learn-more-hover', name: 'Arrow Opening Hover Cue', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Single primary directional link or card CTA.', implementationHint: 'Shift chevron/arrow +4px and slightly open gap on hover.', compositorSafe: true },
  { id: 'fx-checkbox-draw', name: 'Checkmark Stroke Draw', category: 'interaction', source: 'video:leohartman-20', whenToUse: 'Checkboxes, completed tasks, and verification badges.', implementationHint: 'Animate SVG stroke-dashoffset from full length to 0 in 220ms cubic-bezier(0.23, 1, 0.32, 1).', compositorSafe: true },
  // From @LEOHARTMAN.AI — 10 High Craft Transitions Part 2 (B1BDD77B)
  { id: 'fx-dark-mode-wipe', name: 'Ink Dark Mode Wipe', category: 'transition', source: 'video:leohartman-10', whenToUse: 'Theme polarity toggle.', implementationHint: 'View Transitions API circular clip-path expanding from toggle coordinates.', compositorSafe: true },
  { id: 'fx-number-odometer', name: 'Number Odometer Roll', category: 'typography', source: 'video:leohartman-10', whenToUse: 'Live counters, telemetry, stock/pricing updates.', implementationHint: 'Per-digit vertical column translateY roll instead of abrupt text replacement.', compositorSafe: true },
  { id: 'fx-text-decode', name: 'Text Decode Scramble Reveal', category: 'typography', source: 'video:leohartman-10', whenToUse: 'Devtools, Web3, technical hero or section intros.', implementationHint: 'Briefly cycle glyphs to target string over <= 600ms with monospace tabular width.', compositorSafe: true },
  { id: 'fx-drag-lift', name: 'Drag Lift & List Parting', category: 'interaction', source: 'video:leohartman-10', whenToUse: 'Reorderable lists, kanban boards, playlists.', implementationHint: 'Scale(1.03) + deeper tinted shadow on dragged item while siblings translate smoothly around it.', compositorSafe: true },
  { id: 'fx-avatar-fan-out', name: 'Avatar Stack Fan-Out', category: 'interaction', source: 'video:leohartman-10', whenToUse: 'Overlapping face stacks expanding on hover/focus.', implementationHint: 'Spread stacked items horizontally via translateX stagger so each face is legible.', compositorSafe: true },
  { id: 'fx-toast-stack', name: 'Compressible Toast Stack', category: 'transition', source: 'video:leohartman-10', whenToUse: 'Multiple concurrent notifications.', implementationHint: 'Collapse stacked toasts with scale/offset depth and expand smoothly on hover.', compositorSafe: true },
  { id: 'fx-swipe-actions', name: 'Row Swipe Action Reveal', category: 'interaction', source: 'video:leohartman-10', whenToUse: 'Mobile lists, inbox, and quick-edit rows.', implementationHint: 'Translate row on horizontal drag to reveal proportionally scaled action buttons behind it.', compositorSafe: true },
  { id: 'fx-carousel-depth', name: 'Carousel Focal Depth', category: 'scroll', source: 'video:leohartman-10', whenToUse: 'Featured galleries, decks, and showcase carousels.', implementationHint: 'Keep active center card sharp at scale(1.0); gently shrink/soften flanking cards.', compositorSafe: true },
  { id: 'fx-delete-collapse', name: 'Row Delete Collapse', category: 'transition', source: 'video:leohartman-10', whenToUse: 'Removing items from lists or queues.', implementationHint: 'Fade/scale item away and smoothly close the vertical gap via grid-template-rows: 1fr -> 0fr.', compositorSafe: true },
  // Flagship High-Craft Details
  { id: 'fx-shared-element-route', name: 'Shared-Element Route Transition', category: 'transition', source: 'flagship-spec', whenToUse: 'Carrying a card image/bounds seamlessly into a case-study or product detail hero without a hard flash.', implementationHint: 'Use View Transitions API (view-transition-name) or custom WebGL plane morph interpolating bounding rects.', compositorSafe: true },
  { id: 'fx-velocity-distortion-shader', name: 'Velocity-Reactive Distortion Shader', category: 'shader', source: 'flagship-spec', whenToUse: 'Editorial media, galleries, and WebGL showcases responding physically to scroll momentum.', implementationHint: 'Map smoothed Lenis/ScrollTrigger velocity to clamped RGB split, UV wave, or skew uniform (hard-clamp max displacement so text stays legible).', compositorSafe: true },
  { id: 'fx-variable-font-focus', name: 'Kinetic Mask & Variable-Font Focus Shift', category: 'typography', source: 'flagship-spec', whenToUse: 'Expressive headlines, interactive menus, and flagship CTAs.', implementationHint: 'Combine SplitText/clip-path line masks with variable-font wght/opsz transitions on hover/focus and desktop-only magnetic cursor targets.', compositorSafe: true },
  { id: 'fx-web-audio-micro', name: 'Opt-In Web Audio Micro-Design', category: 'interaction', source: 'flagship-spec', whenToUse: 'Flagship interactive experiences, audio-visual studios, and tactile controls.', implementationHint: 'Web Audio API subtle UI ticks, ambient beds, or FFT-driven shader modulation — ALWAYS muted by default and strictly user-triggered.', compositorSafe: true },
  { id: 'fx-preloader-hero-continuity', name: 'Preloader-to-Hero Continuity Handoff', category: 'transition', source: 'flagship-spec', whenToUse: 'Media/WebGL-heavy sites requiring initial asset preloading.', implementationHint: 'Drive a real asset-progress counter that scales/morphs directly into the first hero frame — never a fake spinner or stalled solid curtain.', compositorSafe: true },
];

/**
 * Distilled structural & anti-slop redesign principles from user-supplied videos:
 * - @DXASAD.DESIGN (Real-Estate landing page craft)
 * - @NIKI.AROCA (Dashboard anti-slop redesign)
 * - @YATESVIDS (E-commerce anti-slop redesign)
 * - @ZEEUIUX (Telemetry dashboard 5-rule transformation)
 */
export const CRAFT_DESIGN_PRINCIPLES: CraftDesignPrinciple[] = [
  {
    id: 'principle-pick-a-hero',
    rule: 'Pick one dominant hero centerpiece instead of distributing equal visual weight across 6-8 identical cards.',
    verticals: ['saas', 'fintech', 'devtools', 'ai', 'global'],
    source: 'video:zeeuiux',
    antiSlopBefore: 'Grid of 8 equal purple-glow metric cards competing equally.',
    craftAfter: 'Delete equal-weight card soup; elevate one primary visual/metric to hero scale.',
  },
  {
    id: 'principle-show-dont-chart',
    rule: 'Visualize live state directly on the domain object (cutaway, diagram, product frame) instead of generic donut/bar charts everywhere.',
    verticals: ['saas', 'devtools', 'ai', 'hospitality', 'real-estate'],
    source: 'video:zeeuiux',
    antiSlopBefore: 'Abstract circular gauges and random percentage charts.',
    craftAfter: 'Annotated physical/product cutaway showing real state directly in context.',
  },
  {
    id: 'principle-ditch-bloated-sidebar',
    rule: 'On focused dashboards and consumer fintech apps, drop unnecessary left sidebars in favor of a clean single-row top bar and grouped content regions.',
    verticals: ['fintech', 'saas'],
    source: 'video:niki-aroca',
    antiSlopBefore: 'Dark neon purple dashboard with cluttered sidebar, inconsistent heights, and emoji greeting.',
    craftAfter: 'Bright calm neutral canvas, single disciplined accent color, spacious balance + card block.',
  },
  {
    id: 'principle-strip-clutter-scale-type',
    rule: 'Strip cluttered mini-icon grids and replace timid templates with bold brand polarity and oversized typographic choices.',
    verticals: ['ecommerce', 'food', 'studio', 'editorial'],
    source: 'video:yatesvids',
    antiSlopBefore: 'Timid generic cream template, cluttered 6-card grid, 3 tiny icon columns.',
    craftAfter: 'High-contrast brand colors, monumental condensed headline, giant stacked typographic selectors.',
  },
  {
    id: 'principle-dont-shrink-rearrange',
    rule: 'On tablet and mobile viewports, intentionally rearrange columns (3 -> 2 -> stacked priority) rather than shrinking desktop widgets down.',
    verticals: ['global'],
    source: 'video:zeeuiux',
    antiSlopBefore: 'Desktop grid squished down to unreadable mobile columns.',
    craftAfter: 'Priority-based column reflow at 768px and 390px breakpoints.',
  },
  {
    id: 'principle-hero-depth-cutout-nav',
    rule: 'Layer a crisp foreground subject/cutout across oversized hero typography paired with a compact centered pill navbar and inline search capsule.',
    verticals: ['real-estate', 'hospitality', 'ecommerce'],
    source: 'video:dxasad-design',
    antiSlopBefore: 'Flat text box next to generic stock rectangle.',
    craftAfter: 'Monumental display type behind rising vertical architecture cutout + floating pill nav + compact filter capsule.',
  },
  {
    id: 'principle-tucked-title-depth-overlap',
    rule: 'Scale display titles to command the full measure, tuck them tightly against the media block, and overlap a crisp foreground subject cutout over the letters for real editorial depth.',
    verticals: ['editorial', 'studio', 'portfolio', 'ecommerce', 'hospitality', 'food'],
    source: 'video:charles-unemployed',
    antiSlopBefore: 'Small timid centered title floating politely above a flat photo rectangle.',
    craftAfter: 'Oversized full-width title tucked right onto a halftone-textured image plane with the subject cutout crossing the baseline.',
  },
  {
    id: 'principle-full-width-bottom-wordmark',
    rule: 'For architectural, hospitality, and studio hero frames, anchor a monumental full-width brand wordmark along the bottom edge with quiet lead copy above, darken the lower photo scrim so letters pop cleanly, tuck crisp horizontal project thumbnails right across the letters, and set micro project details in monospace.',
    verticals: ['real-estate', 'hospitality', 'studio', 'portfolio'],
    source: 'video:madebyaverlo',
    antiSlopBefore: 'Centered hero headline + two pill buttons hovering in the middle of a dark image.',
    craftAfter: 'Full-bleed architectural photo, quiet top-left statement, darkened bottom band, horizontal project rail, monospace project details, monumental SYLVE-style bottom wordmark.',
  },
  {
    id: 'principle-fewer-alignment-lines',
    rule: 'Align headings, lists, and primary CTAs to one crisp shared vertical edge; keep buttons on one line, hang opening quote marks, let inline highlights stick out slightly so text aligns flush, use tabular-nums slashed-zero for code, and derive neutral shades from the same brand hue.',
    verticals: ['global'],
    source: 'video:julianames-ai',
    antiSlopBefore: 'Centered header over left-aligned bullets over centered button with wrapped text, dead mismatched grays, and unhung quotes.',
    craftAfter: 'Single consistent left edge, whitespace-nowrap buttons, hanging punctuation, optical highlight outdent, same-hue neutral shades, and clean tabular-nums slashed-zero.',
  },
  {
    id: 'principle-eased-gradients-tinted-shadows',
    rule: 'Use multi-stop eased scrims instead of harsh linear fades, group-fade overlapping layers (isolation: isolate), tint shadows to the surface color instead of muddy gray, use 100svh for full-screen mobile layouts, ship OG meta tags + preview image, ensure >=24–60fps smoothness, and prevent horizontal overflow.',
    verticals: ['global'],
    source: 'video:julianames-ai',
    antiSlopBefore: 'Hard-edged linear gradient overlays, muddy gray drop shadows on colored CTAs, missing OG preview tags, horizontal bleed, and 100vh mobile jumpiness.',
    craftAfter: 'Smooth multi-stop eased scrims, hue-tinted shadows, clean group opacity, complete OG tags + image, smooth 60fps compositor transforms, and svh viewport sizing.',
  },
  {
    id: 'principle-vibe-coded-app-polish',
    rule: 'Prevent app-level AI tells: >=44px touch targets, clear empty states, skeleton/optimistic loading over spinner spam, caching, idempotent submit buttons, human error messages, tactile tap animations, keyboard-safe inputs, proper text scaling & dark/light polarity parity, and persistent user preferences (never wipe prefs on reload).',
    verticals: ['saas', 'fintech', 'devtools', 'ai', 'global'],
    source: 'video:lincolndevine',
    antiSlopBefore: 'Tiny buttons, raw error dumps, double-submit bugs, endless spinners, no caching, blank new-user screens, broken dark/light mode, wiped user prefs, and zero tap feedback.',
    craftAfter: 'Resilient states, caching, persisted user preferences, crisp 44px+ targets, friendly actionable errors, dark/light contrast parity, and restrained active/press micro-feedback.',
  },
  {
    id: 'principle-three-second-opening',
    rule: 'Make the offer and next action readable in 3 seconds: one dominant subject or typographic idea, at most one short paragraph, and push prices/terms/controls below the fold.',
    verticals: ['global'],
    source: 'repo:taste-skill-2.6',
    antiSlopBefore: 'Crowded hero overloaded with price tables, secondary pitches, and multiple competing CTAs.',
    craftAfter: 'Single clear subject, name + one fact the photo cannot show, one clear next action.',
  },
  {
    id: 'principle-eight-section-narrative',
    rule: 'Structure full marketing sites and portfolios as ~8 distinct sections answering one new question with evidence each time, changing visual scale midway.',
    verticals: ['hospitality', 'real-estate', 'ecommerce', 'studio', 'portfolio', 'saas', 'fintech', 'ai', 'devtools'],
    source: 'repo:taste-skill-2.6',
    antiSlopBefore: 'Repetitive 3-section cookie-cutter hero + cards + footer layout.',
    craftAfter: 'Varied vertical rhythm answering one concrete buyer question per chapter with proof.',
  },
  {
    id: 'principle-native-web-platform-first',
    rule: 'Prefer Baseline native browser APIs (dialog, popover, view transitions, container queries, anchor positioning, scroll-driven CSS, content-visibility, svh) over heavy legacy JS dependencies.',
    verticals: ['global'],
    source: 'repo:modern-web-guidance',
    antiSlopBefore: 'Shipping bloated modal/tooltip/scroll JS packages for features browsers now handle natively.',
    craftAfter: 'Clean native HTML/CSS/DOM with graceful progressive enhancement.',
  },
  {
    id: 'principle-plain-b2-action-copy',
    rule: 'Write plain, concrete copy with 2-4 word action-and-object button labels ("Send" must send), label scripted demos, state exact error fixes, and never invent proof or urgency.',
    verticals: ['global'],
    source: 'repo:taste-copywriting',
    antiSlopBefore: 'Vague startup slogans, invented metrics, and clever cryptic button labels.',
    craftAfter: 'Direct everyday verbs, real facts, and one new decision per section.',
  },
  {
    id: 'principle-60-30-10-color-roles',
    rule: 'Give every color a job using the 60-30-10 rule: 60% dominant background canvas, 30% content/surface structure on top, 10% key highlight/accent. Not every color should stand out.',
    verticals: ['global'],
    source: 'video:niki-aroca-603010',
    antiSlopBefore: 'Equal-weight rainbow accents fighting across background, buttons, badges, and cards.',
    craftAfter: 'Calm 60% base canvas, clear 30% content contrast, disciplined 10% accent strictly on key actions.',
  },
  {
    id: 'principle-poster-depth-composition',
    rule: 'Break boxed/predictable hero and poster layouts with intentional subject-type depth: (1) cross the headline plane with the subject so it never looks parked, (2) repeat anchor words behind floating subjects, (3) scale titles behind landscape silhouettes, (4) stack display text to fill tall negative space, (5) break predictable portraits into modular grids, or (6) mask focal photography inside monumental letters.',
    verticals: ['editorial', 'studio', 'portfolio', 'ecommerce', 'hospitality', 'real-estate', 'food'],
    source: 'video:pierredelcourr',
    antiSlopBefore: 'Parked subject below headline, isolated floating cutout in empty space, tiny title lost in sky, predictable boxed portrait.',
    craftAfter: 'Dynamic layered subject-and-type depth where photography and letterforms interlock inside one deliberate composition.',
  },
  {
    id: 'principle-flagship-continuity-and-audio',
    rule: 'Elevate flagship builds with shared-element route transitions (View Transitions API / WebGL plane morphs), clamped velocity-reactive distortion shaders, kinetic masks + variable-font wght/opsz shifts (desktop-only magnetic targets), real asset-progress preloader-to-hero continuity, and opt-in muted-by-default Web Audio micro-design.',
    verticals: ['studio', 'portfolio', 'hospitality', 'real-estate', 'ecommerce', 'gaming', 'web3', 'global'],
    source: 'flagship-spec',
    antiSlopBefore: 'Hard page flashes, fake spinners, un-clamped dizzying scroll shaders, auto-playing audio, static font weights.',
    craftAfter: 'Seamless rect/plane continuity, legible clamped shader response, tactile opt-in audio, and real asset-handoff hero entry.',
  },
  {
    id: 'principle-avoid-layout-thrash-and-mobile-weight',
    rule: 'Prevent layout thrashing and mobile battery/LCP drain: animate only GPU-composited transforms/opacity/clip-path, call ScrollTrigger.refresh() after font/image/route shifts, optimize/compress textures (never multi-MB), cap DPR at [1, 2], pause rAF loops on hidden tabs (document.visibilitychange), and honor prefers-reduced-motion.',
    verticals: ['global'],
    source: 'flagship-spec',
    antiSlopBefore: 'Animating layout properties, stale ScrollTrigger pin positions, unthrottled 3x-4x DPR, multi-MB textures, and loops burning CPU on hidden tabs.',
    craftAfter: 'Silky 60fps compositor loop, refreshed ScrollTriggers, capped DPR, compressed assets, and visibility-paused render loops.',
  },
];

export function selectEffectsForCategory(category: string, limit = 4): CraftEffectPattern[] {
  const prefByCat: Record<string, string[]> = {
    hospitality: ['fx-3d-page-flythrough', 'fx-parallax-layers', 'fx-carousel-depth', 'fx-hero-zoom'],
    'real-estate': ['fx-parallax-layers', 'fx-hero-zoom', 'fx-circle-reveal', 'fx-sticky-titles'],
    ecommerce: ['fx-3d-product-flip', 'fx-object-click-momentum', 'fx-carousel-depth', 'fx-rising-lines'],
    food: ['fx-brushstroke-transition', 'fx-film-grain', 'fx-rising-lines', 'fx-parallax-layers'],
    studio: ['fx-liquid-cursor-reveal', 'fx-grain-dissolve-reveal', 'fx-link-preview', 'fx-dark-mode-wipe'],
    portfolio: ['fx-liquid-cursor-reveal', 'fx-link-preview', 'fx-sticky-titles', 'fx-logo-menu'],
    ai: ['fx-particle-assembly', 'fx-text-decode', 'fx-organic-edge-glow', 'fx-skeleton-reveal'],
    devtools: ['fx-agentic-build', 'fx-text-decode', 'fx-scroll-video', 'fx-dark-mode-wipe'],
    web3: ['fx-particle-assembly', 'fx-hyperspace-tunnel', 'fx-number-odometer', 'fx-text-decode'],
    fintech: ['fx-number-odometer', 'fx-number-pop-in', 'fx-scroll-video', 'fx-circle-reveal'],
    editorial: ['fx-rising-lines', 'fx-film-grain', 'fx-sticky-titles', 'fx-curved-text'],
  };
  const ids = prefByCat[category] || ['fx-parallax-layers', 'fx-rising-lines', 'fx-hero-zoom', 'fx-circle-reveal'];
  return ids
    .map((id) => CRAFT_EFFECT_PATTERNS.find((p) => p.id === id))
    .filter((x): x is CraftEffectPattern => Boolean(x))
    .slice(0, limit);
}

export function selectPrinciplesForCategory(category: string): CraftDesignPrinciple[] {
  return CRAFT_DESIGN_PRINCIPLES.filter(
    (p) => p.verticals.includes('global') || p.verticals.includes(category)
  );
}
