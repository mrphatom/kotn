export async function extractDesignSystem(page) {
    return page.evaluate(async () => {
        // Universal CSS Color 4 -> sRGB hex converter (handles rgb, rgba, oklab, oklch, lab, lch, color(display-p3 ...), color-mix)
        const colorCanvas = document.createElement('canvas');
        colorCanvas.width = 1;
        colorCanvas.height = 1;
        const colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
        const colorCache = new Map();
        const cssColorToHex = (raw) => {
            if (!raw || raw === 'transparent' || raw === 'none')
                return null;
            if (colorCache.has(raw))
                return colorCache.get(raw) ?? null;
            const m = raw.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/);
            if (m) {
                const alpha = m[4] !== undefined ? (m[5] === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
                if (alpha < 0.05) {
                    colorCache.set(raw, null);
                    return null;
                }
                const toHex = (n) => Math.max(0, Math.min(255, Math.round(parseFloat(n)))).toString(16).padStart(2, '0');
                const hex = `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`.toUpperCase();
                colorCache.set(raw, hex);
                return hex;
            }
            if (!colorCtx)
                return null;
            try {
                colorCtx.clearRect(0, 0, 1, 1);
                colorCtx.fillStyle = 'rgba(0,0,0,0)';
                colorCtx.fillStyle = raw;
                colorCtx.fillRect(0, 0, 1, 1);
                const px = colorCtx.getImageData(0, 0, 1, 1).data;
                if (px[3] < 13) {
                    colorCache.set(raw, null);
                    return null;
                }
                const hex = `#${px[0].toString(16).padStart(2, '0')}${px[1].toString(16).padStart(2, '0')}${px[2].toString(16).padStart(2, '0')}`.toUpperCase();
                colorCache.set(raw, hex);
                return hex;
            }
            catch {
                colorCache.set(raw, null);
                return null;
            }
        };
        const describeEl = (el) => {
            const id = el.id ? `#${el.id}` : '';
            const cls = typeof el.className === 'string' && el.className.trim()
                ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
                : '';
            return `${el.tagName.toLowerCase()}${id}${cls}`;
        };
        // 1. CSS Custom Properties (:root / :host) + @font-face + proprietary font host check
        const cssVariables = {};
        const fontFaces = [];
        const licensedHostWarnings = new Set();
        const detectedBpSet = new Set();
        const PAID_FONT_HOSTS = ['use.typekit.net', 'p.typekit.net', 'fast.fonts.net', 'cloud.typography.com', 'use.fontawesome.com'];
        for (const sheet of Array.from(document.styleSheets)) {
            const href = sheet.href || '';
            for (const host of PAID_FONT_HOSTS) {
                if (href.includes(host))
                    licensedHostWarnings.add(`Proprietary/licensed font host detected: ${host} (substitute an open-license equivalent)`);
            }
            try {
                for (const rule of Array.from(sheet.cssRules)) {
                    if (rule instanceof CSSFontFaceRule) {
                        fontFaces.push(rule.cssText);
                        for (const host of PAID_FONT_HOSTS) {
                            if (rule.cssText.includes(host)) {
                                licensedHostWarnings.add(`@font-face references ${host} — do not self-host paid binaries.`);
                            }
                        }
                    }
                    else if (rule instanceof CSSMediaRule) {
                        const cond = rule.conditionText || rule.media.mediaText || '';
                        for (const bm of cond.matchAll(/(?:min|max)-width\s*:\s*([\d.]+)(px|rem|em)/gi)) {
                            const rawVal = parseFloat(bm[1]);
                            const pxVal = bm[2].toLowerCase() === 'px' ? Math.round(rawVal) : Math.round(rawVal * 16);
                            if (pxVal >= 320 && pxVal <= 2560)
                                detectedBpSet.add(pxVal);
                        }
                    }
                    else if (rule instanceof CSSStyleRule && /:root|:host|html/.test(rule.selectorText)) {
                        for (let i = 0; i < rule.style.length; i++) {
                            const prop = rule.style[i];
                            if (prop.startsWith('--') && Object.keys(cssVariables).length < 180) {
                                cssVariables[prop] = rule.style.getPropertyValue(prop).trim();
                            }
                        }
                    }
                }
            }
            catch {
                // cross-origin stylesheet
            }
        }
        // 2. Colors, Spacing, Radii, Shadows, Easings, Durations, Z-index
        const colorMap = new Map();
        const spacingMap = new Map();
        const radiusMap = new Map();
        const shadowMap = new Map();
        const gradientMap = new Map();
        const easingMap = new Map();
        const durationMap = new Map();
        const zIndexList = [];
        const seenZ = new Set();
        const recordColor = (raw, role) => {
            const hex = cssColorToHex(raw);
            if (!hex)
                return;
            const existing = colorMap.get(hex);
            if (existing) {
                existing.count++;
                existing.roles.add(role);
            }
            else {
                colorMap.set(hex, { hex, rgba: raw, count: 1, roles: new Set([role]) });
            }
        };
        const bodyCs = getComputedStyle(document.body);
        const htmlCs = getComputedStyle(document.documentElement);
        const pageBackground = cssColorToHex(bodyCs.backgroundColor) || cssColorToHex(htmlCs.backgroundColor);
        const pageText = cssColorToHex(bodyCs.color) || cssColorToHex(htmlCs.color);
        const allEls = Array.from(document.querySelectorAll('body, body *')).slice(0, 1500);
        for (const el of allEls) {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden')
                continue;
            recordColor(cs.color, 'text');
            recordColor(cs.backgroundColor, 'background');
            if (cs.borderTopWidth !== '0px')
                recordColor(cs.borderTopColor, 'border');
            for (const sp of [cs.paddingTop, cs.paddingLeft, cs.gap]) {
                if (sp && sp !== '0px' && sp !== 'normal') {
                    spacingMap.set(sp, (spacingMap.get(sp) || 0) + 1);
                }
            }
            if (cs.borderRadius && cs.borderRadius !== '0px') {
                radiusMap.set(cs.borderRadius, (radiusMap.get(cs.borderRadius) || 0) + 1);
            }
            if (cs.boxShadow && cs.boxShadow !== 'none') {
                shadowMap.set(cs.boxShadow, (shadowMap.get(cs.boxShadow) || 0) + 1);
            }
            if (cs.backgroundImage && /gradient\(/i.test(cs.backgroundImage)) {
                const grad = cs.backgroundImage.slice(0, 220);
                gradientMap.set(grad, (gradientMap.get(grad) || 0) + 1);
            }
            if (cs.transitionDuration && cs.transitionDuration !== '0s') {
                durationMap.set(cs.transitionDuration, (durationMap.get(cs.transitionDuration) || 0) + 1);
                if (cs.transitionTimingFunction) {
                    easingMap.set(cs.transitionTimingFunction, (easingMap.get(cs.transitionTimingFunction) || 0) + 1);
                }
            }
            if (cs.zIndex && cs.zIndex !== 'auto' && cs.zIndex !== '0') {
                const key = `${cs.zIndex}|${describeEl(el)}`;
                if (!seenZ.has(key) && zIndexList.length < 25) {
                    seenZ.add(key);
                    zIndexList.push({ value: cs.zIndex, selector: describeEl(el) });
                }
            }
        }
        // 3. Fonts & Typography Scale
        const loadedFonts = [];
        document.fonts.forEach((f) => {
            loadedFonts.push({
                family: f.family.replace(/["']/g, ''),
                weight: String(f.weight),
                style: f.style,
                status: f.status,
            });
        });
        const scaleTargets = ['h1', 'h2', 'h3', 'h4', 'p', 'a', 'button', 'nav'];
        const seenScale = new Set();
        const scale = [];
        for (const tag of scaleTargets) {
            const els = Array.from(document.querySelectorAll(tag)).slice(0, 8);
            for (const el of els) {
                const txt = (el.textContent || '').trim().replace(/\s+/g, ' ');
                if (!txt)
                    continue;
                const cs = getComputedStyle(el);
                const key = `${tag}|${cs.fontFamily}|${cs.fontSize}|${cs.fontWeight}`;
                if (seenScale.has(key))
                    continue;
                seenScale.add(key);
                scale.push({
                    tag,
                    fontFamily: cs.fontFamily,
                    fontSize: cs.fontSize,
                    fontWeight: cs.fontWeight,
                    lineHeight: cs.lineHeight,
                    letterSpacing: cs.letterSpacing,
                    textTransform: cs.textTransform,
                    sample: txt.slice(0, 60),
                });
            }
        }
        // 4. Layout Sections
        const sectionCandidates = Array.from(document.querySelectorAll('header, main > section, main > div, body > section, footer')).slice(0, 32);
        const layoutSections = sectionCandidates.map((el, index) => {
            const rect = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            const heading = (el.querySelector('h1, h2, h3')?.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
            const textSample = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 140);
            return {
                index,
                tag: el.tagName.toLowerCase(),
                id: el.id || '',
                className: typeof el.className === 'string' ? el.className.slice(0, 120) : '',
                rect: {
                    x: Math.round(rect.x),
                    y: Math.round(rect.y + window.scrollY),
                    width: Math.round(rect.width),
                    height: Math.round(rect.height),
                },
                display: cs.display,
                position: cs.position,
                backgroundColor: cs.backgroundColor,
                heading,
                textSample,
            };
        });
        const sortTop = (m, limit) => Array.from(m.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([value, count]) => ({ value, count }));
        const breakpointsDetected = detectedBpSet.size > 0
            ? Array.from(detectedBpSet).sort((a, b) => a - b).slice(0, 12)
            : [390, 768, 1024, 1440];
        return {
            cssVariables,
            pageBackground,
            pageText,
            colors: Array.from(colorMap.values())
                .sort((a, b) => b.count - a.count)
                .slice(0, 28)
                .map((c) => ({ hex: c.hex, rgba: c.rgba, count: c.count, roles: Array.from(c.roles) })),
            fonts: {
                loaded: loadedFonts.slice(0, 50),
                fontFaces: fontFaces.slice(0, 35),
                licensedHostWarnings: Array.from(licensedHostWarnings),
                scale: scale.slice(0, 28),
            },
            spacingScale: sortTop(spacingMap, 16),
            radii: sortTop(radiusMap, 12),
            shadows: sortTop(shadowMap, 10),
            gradients: sortTop(gradientMap, 10),
            easingsAndDurations: {
                easings: sortTop(easingMap, 10),
                durations: sortTop(durationMap, 10),
            },
            zIndexLayers: zIndexList.sort((a, b) => Number(b.value) - Number(a.value)),
            breakpointsDetected,
            layoutSections,
        };
    });
}
