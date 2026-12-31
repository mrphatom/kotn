export async function extractDomReport(page) {
    return page.evaluate(() => {
        const meta = {};
        for (const m of Array.from(document.querySelectorAll('meta[name], meta[property]'))) {
            const k = m.getAttribute('name') || m.getAttribute('property');
            const v = m.getAttribute('content');
            if (k && v)
                meta[k] = v;
        }
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
            .slice(0, 80)
            .map((h) => ({
            level: Number(h.tagName.slice(1)),
            text: (h.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 140),
            id: h.id || '',
        }))
            .filter((h) => h.text.length > 0);
        const landmarks = Array.from(document.querySelectorAll('header, nav, main, aside, footer, section[aria-label], [role="banner"], [role="navigation"], [role="main"]'))
            .slice(0, 40)
            .map((el) => ({
            tag: el.tagName.toLowerCase(),
            role: el.getAttribute('role') || '',
            id: el.id || '',
            ariaLabel: el.getAttribute('aria-label') || '',
        }));
        const origin = window.location.origin;
        const internal = new Set();
        const external = new Set();
        for (const a of Array.from(document.querySelectorAll('a[href]'))) {
            const href = a.getAttribute('href') || '';
            if (!href || href.startsWith('#') || href.startsWith('javascript:'))
                continue;
            try {
                const u = new URL(href, origin);
                if (u.origin === origin)
                    internal.add(u.pathname + u.search);
                else
                    external.add(u.href);
            }
            catch {
                // ignore invalid URL
            }
        }
        const forms = Array.from(document.querySelectorAll('form'))
            .slice(0, 15)
            .map((f) => ({
            action: f.getAttribute('action') || '',
            method: (f.getAttribute('method') || 'get').toUpperCase(),
            inputs: Array.from(f.querySelectorAll('input, textarea, select')).map((i) => `${i.tagName.toLowerCase()}[name=${i.getAttribute('name') || i.id || 'unnamed'}]`),
        }));
        const inlineSvgs = Array.from(document.querySelectorAll('svg'))
            .slice(0, 40)
            .map((svg, index) => ({
            index,
            viewBox: svg.getAttribute('viewBox') || '',
            width: svg.getAttribute('width') || getComputedStyle(svg).width,
            height: svg.getAttribute('height') || getComputedStyle(svg).height,
            pathCount: svg.querySelectorAll('path, circle, rect, polygon, line, polyline').length,
            hasMaskOrClip: Boolean(svg.querySelector('mask, clipPath, filter')),
        }));
        const winAny = window;
        const frameworkPayloads = [];
        if (document.getElementById('__NEXT_DATA__') || winAny.__NEXT_DATA__)
            frameworkPayloads.push('Next.js (__NEXT_DATA__)');
        if (winAny.__NUXT__ || document.getElementById('__NUXT_DATA__'))
            frameworkPayloads.push('Nuxt (__NUXT__)');
        if (document.querySelector('astro-island'))
            frameworkPayloads.push('Astro (astro-island)');
        if (document.querySelector('[data-framer-hydrate-v2], [data-framer-name]'))
            frameworkPayloads.push('Framer');
        if (document.querySelector('#root, #__next') && Object.keys(document.querySelector('#root, #__next') || {}).some((k) => k.startsWith('__react'))) {
            frameworkPayloads.push('React (Fiber root)');
        }
        const jsonLd = [];
        for (const s of Array.from(document.querySelectorAll('script[type="application/ld+json"]'))) {
            try {
                jsonLd.push(JSON.parse(s.textContent || '{}'));
            }
            catch {
                // ignore malformed JSON-LD
            }
        }
        return {
            title: document.title || '',
            lang: document.documentElement.lang || '',
            meta,
            headings,
            landmarks,
            links: {
                internal: Array.from(internal).slice(0, 60),
                external: Array.from(external).slice(0, 60),
            },
            forms,
            inlineSvgs,
            frameworkPayloads,
            jsonLd,
        };
    });
}
