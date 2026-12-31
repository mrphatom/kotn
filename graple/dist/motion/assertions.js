/**
 * Checks common real-world GSAP / Lenis / sticky-scroll failure modes statically
 * before a page even hits headless Chromium.
 */
export function checkMotionFailureModes(code, file) {
    const issues = [];
    // 1. Lenis + ScrollTrigger double-rAF drift (only when ticker actually drives lenis.raf)
    const usesLenis = /new\s+Lenis\s*\(/i.test(code);
    const tickerDrivesLenis = /gsap\.ticker\.add\s*\([\s\S]{0,200}lenis\.raf/i.test(code);
    const setsAutoRafFalse = /autoRaf\s*:\s*false/i.test(code);
    if (usesLenis && tickerDrivesLenis && !setsAutoRafFalse) {
        issues.push({
            ruleId: 'motion-lenis-double-raf',
            severity: 'hard-block',
            file,
            excerpt: 'new Lenis(...) driven by gsap.ticker.add without autoRaf: false',
            message: 'Lenis will run its own rAF alongside GSAP ticker, causing scroll jitter and ScrollTrigger drift.',
            fix: 'Pass autoRaf: false to new Lenis({ autoRaf: false }) and call gsap.ticker.lagSmoothing(0).',
            source: 'graple-motion',
        });
    }
    // 2. Sticky element inside overflow: hidden ancestor (require real CSS/class sticky, not bare prose)
    const hasStickyClassOrProp = /position\s*:\s*sticky|class(?:Name)?\s*=\s*["'`{][^"'`}]{0,160}\bsticky\b/.test(code);
    const hasOverflowHidden = /overflow(?:-[xy])?\s*:\s*hidden|overflow-hidden/.test(code);
    if (hasOverflowHidden && hasStickyClassOrProp) {
        const hasClipSafe = /overflow(?:-[xy])?-clip|overflow(?:-[xy])?\s*:\s*clip/.test(code);
        if (!hasClipSafe) {
            issues.push({
                ruleId: 'motion-sticky-overflow-hidden',
                severity: 'warn',
                file,
                excerpt: 'overflow: hidden / overflow-hidden co-occurs with sticky positioning',
                message: 'An ancestor with overflow: hidden breaks position: sticky and pinned scroll tracks.',
                fix: 'Use overflow-x: clip (or overflow: clip) on ancestors of sticky/pinned sections.',
                source: 'graple-motion',
            });
        }
    }
    // 3. ScrollTrigger without cleanup / context inside React effect hooks
    const hasScrollTriggerSetup = /ScrollTrigger\.create|gsap\.(?:to|from|fromTo|timeline)\s*\([\s\S]{0,400}scrollTrigger/.test(code);
    const hasReactEffect = /\buse(?:Layout)?Effect\s*\(/.test(code);
    if (hasScrollTriggerSetup && hasReactEffect) {
        if (!/gsap\.context|useGSAP|\.kill\s*\(|\.revert\s*\(/.test(code)) {
            issues.push({
                ruleId: 'motion-scrolltrigger-leak',
                severity: 'warn',
                file,
                excerpt: 'ScrollTrigger inside React useEffect/useLayoutEffect without gsap.context() or useGSAP()',
                message: 'React strict mode/route changes will stack duplicate ScrollTriggers and leak listeners.',
                fix: 'Wrap GSAP setup in gsap.context(() => { ... }, rootRef) and return () => ctx.revert(), or use useGSAP().',
                source: 'graple-motion',
            });
        }
    }
    return issues;
}
