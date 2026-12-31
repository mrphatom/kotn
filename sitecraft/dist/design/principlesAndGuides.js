export const UI_PRINCIPLES = {
    hierarchy: `## Visual Hierarchy & Scan Order
- Establish ONE unmistakable focal point per viewport. Never give two sibling elements the same visual weight inside a single hero or card.
- Limit every card to at most 3 typographic levels (eyebrow/meta, title, body/value) and at most 1 filled primary CTA per viewport or panel.
- Group related controls by spacing ratio (>= 2× outer separation vs inner gap) BEFORE reaching for borders, dividers, or box-shadows.
- Reserve accent color strictly for active state, primary CTA, and focus rings (<= 10% of visible viewport pixels).
- Anti-slop rule: remove decorative pill badges ("New ✨", "Powered by AI"), stacked KPI ribbons, and competing colored icons inside dense rows.`,
    typography: `## Typography & Rhythm
- Display headlines: tight leading (0.92–1.08), subtle negative tracking (-0.02em to -0.04em), crisp weight contrast against body copy (e.g., 700/800 display over 400/500 body).
- Body copy: 15–18px (never < 14px on mobile), 1.45–1.6 line-height, 55–72ch max measure so readers scan cleanly without losing the next line.
- Numeric data (KPIs, prices, percentages, timers, table cells): ALWAYS apply \`font-variant-numeric: tabular-nums\` and right-align numeric columns.
- Eyebrows / micro-labels: 11–13px, uppercase only for <= 3 words, tracking <= 0.14em. Never apply gradient-clipped text to body paragraphs.
- Webfont loading: pair at most 2 families (+ 1 monospace if technical), preload critical WOFF2 faces, and set \`font-display: swap\`.`,
    color: `## OKLCH Color & WCAG 2.2 Contrast
- Author surfaces, text, borders, and accents in OKLCH (\`oklch(L C H)\`) so perceptual lightness (L) stays uniform across hues without muddy grays or neon blowouts.
- Contrast floors (WCAG 2.2 AA): >= 4.5:1 for normal text (< 18px regular / < 14px bold), >= 3.0:1 for large text (>= 24px regular / >= 18.66px bold) and non-text UI boundaries/icons.
- Prefer tinted off-white/chalk (#F2F3EE, #F8F9FB, #FAF8F4) and deep ink (#0E100D, #111827, #141413) over harsh pure #FFFFFF/#000000 unless editorial high-contrast is intentional.
- Derive hover/pressed states deterministically by shifting OKLCH L by ±0.04–0.06 rather than arbitrary hex guesses.`,
    'dark-mode': `## Dark Mode Engineering
- Dark mode is NOT inverted light mode: build depth by stepping surface lightness UP (+0.03–0.05 OKLCH L per elevation level: bg 0.13 -> surface 0.17 -> raised 0.22) instead of black drop shadows.
- Desaturate high-chroma accents by 10–20% in dark mode so buttons and links do not vibrate on obsidian backgrounds.
- Use translucent hairline borders (\`color-mix(in oklch, white 10%, transparent)\` or L=0.28) to separate cards cleanly without harsh white boxes.
- Always verify dark-mode body text and muted ink contrast (>= 4.5:1) under \`prefers-color-scheme: dark\`.`,
    spacing: `## Spacing, Grids & Layout Discipline
- Lock every padding, gap, and margin to a strict 4px/8px geometric scale (4, 8, 12, 16, 24, 32, 48, 64, 96, 128).
- Law of Common Region: a container's outer padding must ALWAYS be >= the gap between its internal children so grouped items read as one unit.
- Lock left/right outer edges to a consistent container gutter across all sections — never let one section drift 8–16px off the page grid.
- Touch targets: >= 44×44px on mobile (or >= 40px height with >= 8px sibling separation); >= 36px height on desktop buttons/inputs.`,
    'cards-and-tables': `## Cards, Lists & Data Tables
- Cards: uniform padding (20–24px desktop, 16px mobile), single clear top-left title, aligned footer actions, max 2 large numbers per card. Never nest bordered cards inside bordered cards.
- Data tables: semantic \`<thead>/<th>\` with \`scope="col"\`, wrap in \`overflow-x-auto\` for narrow viewports, left-align text, right-align \`tabular-nums\` figures, keep row height 44–52px with 1px hairline dividers.
- Records are scanned, not read: keep row secondary detail concise (<= 6 words on mobile) and separate metadata with crisp \`·\` separators.`,
    'forms-and-inputs': `## Form Controls & Input Craft
- Place explicit \`<label for>\` permanently above every control — placeholders vanish on focus and NEVER replace labels.
- Match input height (40–44px) and border radius to sibling buttons so inline search/subscribe bars align pixel-for-pixel.
- Style all 5 states explicitly: default, hover, \`:focus-visible\` (2px solid ring with 2px offset), error (border + icon + \`aria-describedby\` message), and disabled.`,
    'icon-drawing': `## Custom Icon & SVG Craft
- Draw on an integer \`viewBox="0 0 24 24"\` with a 2px live-area inset (geometry inside 2..22) so icons never clip at edges or look oversized next to text.
- Unify stroke weight across the entire set (1.5px or 2px), consistent \`stroke-linecap="round"\` and \`stroke-linejoin="round"\`, and \`fill="none"\` (unless solid set).
- Test every custom SVG at actual ship sizes (16px, 24px, 48px) on BOTH light and dark backgrounds — small gaps (< 1.5px at 24px) fuse into blobs at 16px.
- Use \`currentColor\` instead of hardcoded hex fills; add \`aria-hidden="true"\` on decorative icons or \`role="img"\` + \`<title>\` on standalone semantic icons.`,
    motion: `## Motion & Micro-Interactions
- Animate composite-only properties (\`transform\`, \`opacity\`, \`clip-path\`). Never animate \`width\`, \`height\`, \`top\`, \`left\`, or \`box-shadow\` per frame.
- Timing curves: UI micro-interactions 120–220ms \`cubic-bezier(0.22, 1, 0.36, 1)\`; dialogs/drawers 220–300ms enter, 160–200ms exit; active press \`scale(0.98)\`.
- Popovers and menus should scale from their trigger origin (\`transform-origin\`) by 0.96 -> 1.0 + opacity, never slide 40px from across the screen.
- Always honor \`prefers-reduced-motion: reduce\` by disabling scroll-scrubbed travel/parallax and clamping opacity fades to <= 150ms.`,
    dashboards: `## Product & Dashboard Surfaces
- Sit every product screen inside a real app shell (navigation rail or top bar, breadcrumb/page title, right-aligned primary action) with app-scale headings (20–28px, never 72px marketing hero type).
- Use realistic domain sample data (plausible names, ISO/formatted dates, realistic currencies, varied statuses) — never "Lorem ipsum", "User 1", or "TBD".
- Define all 4 async states explicitly: Loading (geometry-matched skeleton), Empty (illustration/icon + clear next action), Error (plain message + Retry button), and Populated.`,
    marketing: `## Marketing & Landing Pages
- Keep hero copy beside product UI or photography — never stack thin text directly over busy photos without a verified >= 4.5:1 contrast scrim.
- Lead with what the product does + who it is for in <= 12 words, backed immediately by concrete proof (real product UI, verifiable metrics, or live demo).
- One dominant primary CTA above the fold; demote secondary actions to outline/ghost. Keep header links to 4–6 clear destinations and preserve real footer links.`,
};
export const UX_PRINCIPLES = {
    clarity: `## First-Visit Clarity & Cognitive Load
- Within 5 seconds a first-time visitor must answer: (1) What is this? (2) What can I do here? (3) What happens if I click the primary button?
- Write concrete outcome-first action labels ("Book a 15-Min Fit Call", "Export glTF Scene", "Save Team Rules") — ban vague verbs ("Submit", "Continue", "Proceed", "OK", "Click here", "Learn more").
- Explain domain acronyms on first use or replace insider jargon with plain language.`,
    forms: `## Forms, Validation & Friction Reduction
- Ask only for fields strictly required right now; move optional configuration behind progressive disclosure (drawer, accordion, or Step 2).
- Validate on blur and on submit — NEVER flash red error text while the user is still typing their first characters.
- Connect every field error via \`aria-describedby\`, announce form-level summaries with \`role="alert"\`, move focus to the first invalid input, and preserve all entered values on error.`,
    flows: `## Destructive Actions, Feedback & Recovery
- Reversible actions (archive, mute, hide, toggle): apply optimistically with an immediate Undo toast instead of a blocking confirmation modal.
- Irreversible destructive actions (delete workspace, revoke key, charge card): require an explicit confirmation dialog naming the exact affected object + distinct danger button.
- Every click needs visual feedback within < 100ms; tasks > 400ms must display deterministic progress or explicit status copy and prevent double-submission.`,
    navigation: `## Navigation & Information Architecture
- Keep primary navigation to 4–7 top-level destinations with mutually exclusive labels. Highlight the active route with \`aria-current="page"\`.
- Support direct URL state (filters, tabs, modals where shareable) and never break browser Back/Forward navigation.
- Group secondary account/settings utilities away from primary task navigation.`,
    onboarding: `## Onboarding & Activation
- Show immediate value before demanding account creation or lengthy setup questionnaires.
- Pre-populate realistic sample/starter templates or live defaults so new users see a working product instead of a barren screen.
- Limit setup checklists to 3–5 concrete steps with instant completion feedback and a visible Skip option.`,
    'empty-and-error-states': `## Empty, Loading & Error States
- Empty state: explain WHY it is empty (first-time vs filtered-to-zero) and provide ONE direct primary button to fix it ("Create First Project" or "Reset Filters").
- Error state: state what failed in plain words (never raw stack traces or "Something went wrong"), keep user input intact, and offer an immediate Retry or fallback path.
- Loading state: match final layout geometry with subtle skeletons to avoid CLS jumps.`,
    'pricing-and-conversion': `## Pricing & Conversion Trust
- Highlight one recommended tier clearly without visual clutter; limit comparison cards to 3–4 tiers with crisp, scannable differences.
- Place trust micro-copy directly beneath the primary CTA (e.g. "No card required", "100% client-owned code", "Cancel anytime").
- Never hide total cost, setup fees, or billing cadence until checkout.`,
    mobile: `## Mobile Ergonomics & Responsive Reflow
- Keep primary actions inside natural thumb reach (bottom bar or sticky footer CTA on long mobile flows).
- Collapse multi-column grids cleanly into single-column stacks below 768px with zero horizontal overflow (\`scrollWidth <= innerWidth\`).
- Never hide essential row/card actions behind hover-only states — touch screens have no hover.`,
};
export const PLATFORM_GUIDES = {
    'three-js': `## Three.js / React Three Fiber Production Guide
1. **Frame-budget gating:** Wrap every \`<Canvas>\` with \`IntersectionObserver\` (\`frameloop={isVisible ? 'always' : 'demand'}\`) and clamp \`dpr={[1, 1.5]}\` so offscreen canvases burn 0% GPU.
2. **Disposal discipline:** Always dispose custom \`BufferGeometry\`, \`ShaderMaterial\`, \`WebGLRenderTarget\`, and \`Texture\` instances in \`useEffect\` cleanup.
3. **Shader safety:** Avoid GLSL reserved identifiers (\`sample\`, \`patch\`, \`flat\`, \`filter\`, \`input\`, \`output\`, \`centroid\`). Normalize UVs on procedural \`ExtrudeGeometry\` using \`computeBoundingBox()\`.
4. **Lighting & tone mapping:** Pair \`THREE.ACESFilmicToneMapping\` with an HDRI/procedural \`<Environment>\` + directional rim light so dark metallic PBR materials hold crisp specular highlights.
5. **Fallback & reduced motion:** Pause continuous auto-rotation under \`prefers-reduced-motion: reduce\` and provide a graceful static fallback if WebGL2 context creation fails.`,
    'react-native': `## React Native & Expo Craft Guide
1. **Safe areas & touch targets:** Wrap screens in \`SafeAreaView\`/\`useSafeAreaInsets\`, enforce >= 44pt targets (\`hitSlop={10}\` on icon buttons), and keep buttons <= 2 words.
2. **Lists & animations:** Use \`FlashList\` or memoized \`FlatList\` with stable \`keyExtractor\`; drive gestures/springs on the UI thread via \`react-native-reanimated\` + \`react-native-gesture-handler\`.
3. **Mobile copy discipline:** <= 40 static words per screen, no explanatory sentence beneath the nav title, <= 6 words on row secondary lines.
4. **Platform fidelity:** Respect iOS sheet detents, \`expo-haptics\` on destructive/toggle actions, Dynamic Type scaling, and Android hardware back navigation.`,
    swiftui: `## SwiftUI & Apple HIG Guide
1. **Semantic materials & colors:** Use \`.primary\`, \`.secondary\`, \`.background\`, and \`.regularMaterial\` so Light, Dark, and Increased Contrast adapt natively.
2. **Typography:** Use Dynamic Type styles (\`.title2\`, \`.headline\`, \`.body\`, \`.caption\`) with \`.monospacedDigit()\` for numeric counters and timers.
3. **Motion:** Prefer \`.spring(response: 0.32, dampingFraction: 0.82)\` and respect \`@Environment(\\.accessibilityReduceMotion)\`.
4. **Navigation:** Use \`NavigationStack\` with native toolbar placements instead of custom hand-rolled nav headers.`,
    dashboard: `## Dashboard Architecture Guide
1. **App shell:** Fixed left sidebar (240–260px, collapsible to drawer on mobile) or crisp top bar, breadcrumb + 20–24px page title, single primary action right-aligned.
2. **KPI band:** Max 4 KPI cards per row, each containing label, \`tabular-nums\` metric, and one delta trend (never cram 3 competing badges or sparklines into a tiny card).
3. **Tables & filters:** Place search + filter controls directly above the table; use semantic \`<thead>/<th>\`, \`overflow-x-auto\`, right-aligned numbers, and explicit Loading/Empty/Error states.
4. **Charts:** Always provide accessible text summaries, clear axis units, and colorblind-safe OKLCH series separation.`,
    'landing-page': `## High-Conversion Landing Page Guide
1. **Above-the-fold hero:** One clear headline (<= 10 words), 1–2 line subhead naming target audience + outcome, ONE filled primary CTA + optional subordinate ghost CTA, and real visual proof beside it.
2. **Section cadence:** Alternate density and surface polarity (e.g., chalk -> soft neutral -> deep obsidian/accent) with 80–120px desktop / 56–72px mobile vertical rhythm.
3. **Proof before pitch:** Show real UI, live metrics, named testimonials, or interactive demos before asking for contact details.
4. **SEO & Core Web Vitals:** Single \`<h1>\`, semantic landmarks, preloaded WOFF2 fonts, compressed WebP/AVIF with explicit dimensions, JSON-LD schema, and zero CLS.`,
    shopify: `## Shopify Liquid & Storefront Guide
1. **LCP & Perf:** Defer non-critical app embeds, set explicit \`width\`/\`height\` on product media, apply \`loading="eager"\` + \`fetchpriority="high"\` to the hero/primary product image ONLY.
2. **Conversion clarity:** Sticky mobile Add-to-Cart bar, transparent shipping/returns line directly under CTA, clear out-of-stock variant states, and fast slide-out cart drawer.
3. **Liquid hygiene:** Scope CSS to section IDs (\`#shopify-section-{{ section.id }}\`), support theme editor live updates, and preserve accessible keyboard focus inside drawers.`,
    widget: `## Interactive Calculator / Article Widget Guide
1. **Immediate utility:** Pre-fill realistic domain default inputs so a real calculated output renders on first paint — NEVER show \`$0\`, \`NaN\`, or empty placeholders.
2. **Live feedback:** Recalculate synchronously on slider/input change with \`tabular-nums\`, explicit units (USD, %, hrs/wk), and one contextual next-step CTA tied to the result.
3. **Embeddable resilience:** Self-contained responsive layout (320px–960px), zero horizontal scroll, keyboard-accessible range sliders.`,
    sales: `## Sales Collateral & Deck Guide
1. **Narrative arc:** Quantified cost of the status quo -> concrete proof -> 3-step delivery model -> transparent scope & ownership -> single direct CTA.
2. **Slide discipline:** One claim per slide, <= 55 words, large readable display headline (>= 48px), generous margins (>= 64px), and visual contrast alternation.
3. **Specificity:** Ban vague filler ("modern", "seamless", "elevate"); cite observed load times, conversion numbers, deliverables, and exact turnaround windows.`,
    'remotion-video': `## Remotion Product Film Guide
1. **Pacing & motion:** 30fps or 60fps, 1–2s per narrative beat, spring physics (\`damping: 18–24\`, \`stiffness: 160–220\`) for crisp UI entrances, >= 8% safe-area padding.
2. **Readability:** Minimum 32px body text at 1080p, high contrast (>= 7:1 on dark video frames), max 1 focal UI action per shot.
3. **Verification:** Render representative keyframes (\`0%\`, \`25%\`, \`50%\`, \`75%\`, \`95%\`) and visually inspect before encoding the final MP4.`,
};
export const REVIEW_RULES = {
    accessibility: [
        '[CRITICAL] Normal text (<18px) must meet >= 4.5:1 WCAG 2.2 AA contrast; large text (>=24px or >=18.66px bold) & UI controls >= 3.0:1.',
        '[CRITICAL] Every interactive element must be keyboard-reachable via Tab with a visible :focus-visible outline/ring.',
        '[CRITICAL] Every form control needs a programmatic <label for>, wrapping <label>, aria-label, or aria-labelledby.',
        '[CRITICAL] Icon-only buttons and links must carry a descriptive aria-label.',
        '[SERIOUS] Mobile touch targets (390px) must be >= 44x44px (or >= 40px with >= 8px sibling gap).',
        '[SERIOUS] Every content <img> needs descriptive alt text (purely decorative images use alt="").',
        '[MINOR] Respect prefers-reduced-motion: reduce for parallax, scroll-scrub, and continuous loops.',
    ],
    visual: [
        '[CRITICAL] Zero horizontal overflow (documentElement.scrollWidth <= window.innerWidth) at 1440px, 768px, and 390px.',
        '[SERIOUS] No overlapping text or colliding sibling interactive bounding boxes.',
        '[SERIOUS] Keep at most 1 filled primary CTA per viewport/card to prevent competing focal points.',
        '[SERIOUS] Numeric KPIs, prices, and table figures must use font-variant-numeric: tabular-nums.',
        '[MINOR] Keep body copy measure <= 75ch and padding/gap values aligned to a 4px/8px rhythm.',
        '[MINOR] Maintain container outer padding >= inner child gap (law of common region).',
    ],
    animation: [
        '[CRITICAL] Animate composite-only properties (transform, opacity, clip-path); avoid per-frame layout thrashing.',
        '[SERIOUS] Gate WebGL/canvas loops with IntersectionObserver so offscreen scenes pause automatically.',
        '[SERIOUS] Hover and press transitions must use 120–240ms ease-out timing with zero layout shift.',
    ],
    content: [
        '[CRITICAL] Zero placeholder text ("Lorem ipsum", "TBD", "TODO", "Foo bar", "Coming soon") in shipped UI.',
        '[SERIOUS] Primary CTAs must name the concrete outcome, never vague "Submit", "Continue", "OK", or "Click here".',
        '[MINOR] Strip AI-copy tells ("It\'s not X, it\'s Y", "No X, no Y, no Z", "revolutionize", "seamless", "unleash").',
    ],
    comprehension: [
        '[CRITICAL] Every screen needs a clear headline/title naming what the visitor is looking at.',
        '[SERIOUS] Non-form screens must not display > 3 form inputs above the main content.',
        '[SERIOUS] Explain insider acronyms or replace them with plain language.',
        '[SERIOUS] Phone screens: <= 40 static words, no sentence subtitle under title, <= 6 words per row detail, <= 2 words per button.',
    ],
    'ai-features': [
        '[SERIOUS] Clearly distinguish AI-generated output from verified data and provide instant undo/edit/retry controls.',
        '[SERIOUS] Never fake streaming or trap users behind endless spinners; surface actionable error recovery.',
    ],
};
export function queryPrinciples(bank, topic, query) {
    const keys = Object.keys(bank);
    const needle = `${topic || ''} ${query || ''}`.trim().toLowerCase();
    if (!needle) {
        return {
            matchedTopics: keys,
            content: keys.map((k) => bank[k]).join('\n\n'),
        };
    }
    const scored = keys
        .map((k) => {
        const text = `${k} ${bank[k]}`.toLowerCase();
        let score = 0;
        for (const word of needle.split(/[^a-z0-9-]+/).filter((w) => w.length > 2)) {
            if (k === word)
                score += 8;
            else if (k.includes(word))
                score += 5;
            if (text.includes(word))
                score += 1;
        }
        return { k, score };
    })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
    const chosen = scored.length > 0 ? scored.slice(0, 3).map((s) => s.k) : keys.slice(0, 3);
    return {
        matchedTopics: chosen,
        content: chosen.map((k) => bank[k]).join('\n\n'),
    };
}
