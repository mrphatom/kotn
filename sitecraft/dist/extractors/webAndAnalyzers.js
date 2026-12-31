import TurndownService from 'turndown';
import { launchCraftBrowser } from '../utils/launchBrowser.js';
import { cacheGet, cacheSet } from '../utils/cache.js';
import { mapSiteRoutes } from './mapSite.js';
const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
function isLikelyCreditCard(digits) {
    if (digits.length < 13 || digits.length > 19)
        return false;
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
        let n = parseInt(digits[i], 10);
        if (alt) {
            n *= 2;
            if (n > 9)
                n -= 9;
        }
        sum += n;
        alt = !alt;
    }
    return sum % 10 === 0;
}
export async function scrapeUrl(params) {
    const format = params.format || 'markdown';
    const cacheKey = `${params.url}|${format}|${params.render !== false}|${Boolean(params.main_content_only)}`;
    if (!params.bypass_cache) {
        const cached = await cacheGet('scrape', cacheKey);
        if (cached)
            return { ...(cached.value || {}), fromCache: true };
    }
    let html = '';
    let title = '';
    let description = '';
    let canonical = '';
    if (params.render === false) {
        const res = await fetch(params.url, { redirect: 'follow' });
        html = await res.text();
        title = (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '').trim();
        description = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] || '').trim();
    }
    else {
        const { browser } = await launchCraftBrowser({ headless: true });
        try {
            const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
            await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
            await page.waitForTimeout(1200);
            const data = await page.evaluate((mainOnly) => {
                const root = (mainOnly ? document.querySelector('main, article, [role="main"]') : null) || document.body;
                const clone = root.cloneNode(true);
                clone.querySelectorAll('script, style, noscript, iframe').forEach((el) => el.remove());
                return {
                    html: clone.innerHTML,
                    title: document.title || '',
                    description: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
                    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
                };
            }, Boolean(params.main_content_only));
            html = data.html;
            title = data.title;
            description = data.description;
            canonical = data.canonical;
        }
        finally {
            await browser.close();
        }
    }
    const markdown = turndown.turndown(html).replace(/\n{3,}/g, '\n\n').trim();
    const result = {
        url: params.url,
        format,
        ...(params.include_metadata !== false ? { metadata: { title, description, canonical } } : {}),
        content: format === 'html' ? html : format === 'json' ? { title, description, canonical, markdown } : markdown,
        wordCount: markdown.split(/\s+/).filter(Boolean).length,
        fromCache: false,
    };
    await cacheSet('scrape', cacheKey, result);
    return result;
}
export async function batchScrape(params) {
    const size = Math.min(Math.max(params.batch_size ?? 4, 1), 10);
    const results = [];
    for (let i = 0; i < params.urls.length; i += size) {
        const chunk = params.urls.slice(i, i + size);
        const settled = await Promise.all(chunk.map(async (u) => {
            try {
                const data = await scrapeUrl({ url: u, format: params.format || 'markdown' });
                return { url: u, ok: true, data };
            }
            catch (err) {
                return { url: u, ok: false, error: err instanceof Error ? err.message : String(err) };
            }
        }));
        results.push(...settled);
    }
    return { total: params.urls.length, succeeded: results.filter((r) => r.ok).length, results };
}
export async function crawlSite(params) {
    const maxPages = Math.min(Math.max(params.max_pages ?? 8, 1), 40);
    const mapped = await mapSiteRoutes(params.url, maxPages);
    const targetUrls = mapped.urls.slice(0, maxPages);
    const scraped = await batchScrape({ urls: targetUrls, batch_size: 3, format: 'markdown' });
    return {
        origin: mapped.origin,
        discoveredUrls: mapped.urls.length,
        crawledCount: scraped.results.length,
        pages: scraped.results.map((r) => ({
            url: r.url,
            ok: r.ok,
            error: r.error,
            metadata: r.data?.metadata,
            wordCount: r.data?.wordCount,
            excerpt: String(r.data?.content || '').slice(0, 500),
        })),
    };
}
export async function analyzeHtml(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
        await page.waitForTimeout(1000);
        return await page.evaluate((opts) => {
            const h1s = Array.from(document.querySelectorAll('h1'));
            const imgs = Array.from(document.querySelectorAll('img'));
            const imgsMissingAlt = imgs.filter((i) => !i.hasAttribute('alt')).length;
            const decorativeImages = imgs.filter((i) => i.hasAttribute('alt') && i.getAttribute('alt') === '').length;
            const inputs = Array.from(document.querySelectorAll('input:not([type="hidden"]), textarea, select'));
            const unlabeledInputs = inputs.filter((inp) => {
                const id = inp.id;
                return (!inp.getAttribute('aria-label') &&
                    !inp.getAttribute('aria-labelledby') &&
                    !inp.closest('label') &&
                    !(id && document.querySelector(`label[for="${CSS.escape(id)}"]`)));
            }).length;
            const seo = opts.check_seo !== false ? {
                title: document.title || null,
                titleLength: (document.title || '').length,
                metaDescription: document.querySelector('meta[name="description"]')?.getAttribute('content') || null,
                canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null,
                robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || null,
                lang: document.documentElement.lang || null,
                h1Count: h1s.length,
                h1Text: h1s.map((h) => (h.textContent || '').trim()).slice(0, 3),
                hasViewport: Boolean(document.querySelector('meta[name="viewport"]')),
                hasOpenGraph: Boolean(document.querySelector('meta[property^="og:"]')),
                jsonLdCount: document.querySelectorAll('script[type="application/ld+json"]').length,
            } : undefined;
            const accessibility = opts.check_accessibility !== false ? {
                imagesTotal: imgs.length,
                imagesMissingAlt: imgsMissingAlt,
                decorativeImages,
                unlabeledFormControls: unlabeledInputs,
                hasMainLandmark: Boolean(document.querySelector('main, [role="main"]')),
                hasNavLandmark: Boolean(document.querySelector('nav, [role="navigation"]')),
                hasSkipLink: Boolean(document.querySelector('a[href^="#main"], a.skip-link')),
                buttonsWithoutLabel: Array.from(document.querySelectorAll('button')).filter((b) => !(b.textContent || '').trim() && !b.getAttribute('aria-label')).length,
            } : undefined;
            const semantic = opts.check_semantic !== false ? {
                header: document.querySelectorAll('header').length,
                nav: document.querySelectorAll('nav').length,
                main: document.querySelectorAll('main').length,
                section: document.querySelectorAll('section').length,
                article: document.querySelectorAll('article').length,
                footer: document.querySelectorAll('footer').length,
                divs: document.querySelectorAll('div').length,
            } : undefined;
            const winAny = window;
            const frameworks = [];
            if (opts.detect_frameworks !== false) {
                if (document.getElementById('__NEXT_DATA__') || winAny.__NEXT_DATA__)
                    frameworks.push('Next.js');
                if (winAny.__NUXT__ || document.getElementById('__NUXT_DATA__'))
                    frameworks.push('Nuxt');
                if (document.querySelector('astro-island'))
                    frameworks.push('Astro');
                if (document.querySelector('[data-framer-hydrate-v2], [data-framer-name]'))
                    frameworks.push('Framer');
                if (document.querySelector('#root, #__next'))
                    frameworks.push('React');
                if (winAny.__VUE__ || document.querySelector('[data-v-]'))
                    frameworks.push('Vue');
                if (document.querySelector('[ng-version]'))
                    frameworks.push('Angular');
            }
            return { url: window.location.href, seo, accessibility, semantic, frameworks };
        }, params);
    }
    finally {
        await browser.close();
    }
}
export async function analyzeJavascript(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    const maxKb = params.max_bundle_size_kb ?? 2000;
    const bundles = [];
    const detectedLibraries = new Set();
    const PATTERNS = [
        ['React', /react-dom|__reactFiber|createElement/],
        ['Next.js', /__NEXT_DATA__|_next\/static/],
        ['Vue', /__VUE__|createVNode/],
        ['Nuxt', /__NUXT__|_nuxt\//],
        ['Svelte', /svelte-/],
        ['Three.js', /WebGLRenderer|ShaderMaterial|MeshPhysicalMaterial|THREE\.REVISION/],
        ['React Three Fiber', /react-three-fiber|__r3f/],
        ['GSAP', /ScrollTrigger|SplitText|gsap\.registerPlugin|GreenSock/],
        ['Lenis', /lenis-smooth|smoothWheel|touchInertiaExponent/],
        ['Framer Motion', /framer-motion|ProjectionNode/],
        ['Lottie', /lottie-web|bodymovin/],
        ['PixiJS', /PIXI\.Application|pixi\.js/],
        ['Babylon.js', /BABYLON\.Engine/],
        ['Tailwind CSS', /tailwindcss/],
        ['jQuery', /jQuery\.fn\.jquery/],
        ['Stripe', /js\.stripe\.com/],
        ['Google Analytics / GTM', /googletagmanager|gtag\(/],
    ];
    try {
        const page = await browser.newPage();
        page.on('response', async (res) => {
            try {
                const u = res.url();
                const ct = (res.headers()['content-type'] || '').toLowerCase();
                if (!u.endsWith('.js') && !u.endsWith('.mjs') && !ct.includes('javascript'))
                    return;
                const text = await res.text();
                const sizeKb = Number((Buffer.byteLength(text, 'utf8') / 1024).toFixed(1));
                const oversized = sizeKb > maxKb;
                const hits = [];
                if (params.detect_libraries !== false && !oversized) {
                    for (const [name, rx] of PATTERNS) {
                        if (rx.test(text) || rx.test(u)) {
                            hits.push(name);
                            detectedLibraries.add(name);
                        }
                    }
                }
                if (params.analyze_bundles !== false) {
                    bundles.push({ url: u, sizeKb, oversized, librariesHit: hits });
                }
            }
            catch { }
        });
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
        await page.waitForTimeout(1000);
        const inlineCount = await page.evaluate(() => document.querySelectorAll('script:not([src])').length);
        const totalKb = Number(bundles.reduce((s, b) => s + b.sizeKb, 0).toFixed(1));
        return {
            url: params.url,
            totalExternalBundles: bundles.length,
            inlineScriptTags: inlineCount,
            totalJsSizeKb: totalKb,
            detectedLibraries: Array.from(detectedLibraries).sort(),
            bundles: bundles.sort((a, b) => b.sizeKb - a.sizeKb).slice(0, 30),
        };
    }
    finally {
        await browser.close();
    }
}
export async function analyzeCss(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        await page.coverage.startCSSCoverage();
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 35000 }).catch(() => { });
        await page.waitForTimeout(1200);
        const coverage = await page.coverage.stopCSSCoverage();
        let totalBytes = 0;
        let usedBytes = 0;
        for (const c of coverage) {
            totalBytes += (c.text || '').length;
            for (const r of c.ranges)
                usedBytes += r.end - r.start;
        }
        const details = await page.evaluate((opts) => {
            const mediaQueries = new Set();
            const selectors = [];
            let ruleCount = 0;
            const customProps = {};
            for (const sheet of Array.from(document.styleSheets)) {
                try {
                    for (const rule of Array.from(sheet.cssRules)) {
                        ruleCount++;
                        if (rule instanceof CSSMediaRule) {
                            mediaQueries.add(rule.conditionText || rule.media.mediaText);
                        }
                        else if (rule instanceof CSSStyleRule) {
                            if (opts.include_selectors && selectors.length < (opts.max_selectors ?? 80)) {
                                selectors.push(rule.selectorText);
                            }
                            if (/:root|:host/.test(rule.selectorText)) {
                                for (let i = 0; i < rule.style.length; i++) {
                                    const p = rule.style[i];
                                    if (p.startsWith('--'))
                                        customProps[p] = rule.style.getPropertyValue(p).trim();
                                }
                            }
                        }
                    }
                }
                catch { }
            }
            return {
                stylesheetCount: document.styleSheets.length,
                ruleCount,
                mediaQueries: Array.from(mediaQueries).slice(0, 40),
                customProps,
                selectors,
            };
        }, params);
        return {
            url: params.url,
            coverage: {
                totalBytes,
                usedBytes,
                usedPercent: totalBytes > 0 ? Number(((usedBytes / totalBytes) * 100).toFixed(1)) : 0,
            },
            ...details,
        };
    }
    finally {
        await browser.close();
    }
}
export async function extractStructuredData(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage();
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
        return await page.evaluate((opts) => {
            const jsonLd = [];
            if (opts.include_jsonld !== false) {
                for (const s of Array.from(document.querySelectorAll('script[type="application/ld+json"]'))) {
                    try {
                        jsonLd.push(JSON.parse(s.textContent || '{}'));
                    }
                    catch { }
                }
            }
            const openGraph = {};
            if (opts.include_opengraph !== false) {
                for (const m of Array.from(document.querySelectorAll('meta[property^="og:"]'))) {
                    const p = m.getAttribute('property');
                    const c = m.getAttribute('content');
                    if (p && c)
                        openGraph[p] = c;
                }
            }
            const twitterCards = {};
            if (opts.include_twitter_cards !== false) {
                for (const m of Array.from(document.querySelectorAll('meta[name^="twitter:"]'))) {
                    const n = m.getAttribute('name');
                    const c = m.getAttribute('content');
                    if (n && c)
                        twitterCards[n] = c;
                }
            }
            const microdata = [];
            if (opts.include_microdata !== false) {
                for (const el of Array.from(document.querySelectorAll('[itemscope]')).slice(0, 20)) {
                    const props = {};
                    for (const p of Array.from(el.querySelectorAll('[itemprop]'))) {
                        const k = p.getAttribute('itemprop');
                        const v = p.getAttribute('content') || (p.textContent || '').trim();
                        if (k && v)
                            props[k] = v.slice(0, 200);
                    }
                    microdata.push({ type: el.getAttribute('itemtype') || '', props });
                }
            }
            return { url: window.location.href, jsonLd, openGraph, twitterCards, microdata };
        }, params);
    }
    finally {
        await browser.close();
    }
}
export async function extractContacts(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage();
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
        const { text, mailtos, tels } = await page.evaluate(() => ({
            text: document.body.innerText || '',
            mailtos: Array.from(document.querySelectorAll('a[href^="mailto:"]')).map((a) => (a.getAttribute('href') || '').replace(/^mailto:/i, '').split('?')[0].trim()),
            tels: Array.from(document.querySelectorAll('a[href^="tel:"]')).map((a) => (a.getAttribute('href') || '').replace(/^tel:/i, '').trim()),
        }));
        const emails = new Set();
        if (params.extract_emails !== false) {
            for (const em of mailtos.filter(Boolean))
                emails.add(em.toLowerCase());
            for (const m of text.matchAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)) {
                emails.add(m[0].toLowerCase());
            }
        }
        const phones = new Set();
        if (params.extract_phones !== false) {
            for (const t of tels.filter(Boolean))
                phones.add(t);
            for (const m of text.matchAll(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/g)) {
                const digits = m[0].replace(/\D/g, '');
                if (digits.length >= 10 && digits.length <= 15 && !isLikelyCreditCard(digits)) {
                    phones.add(m[0].trim());
                }
            }
        }
        const addresses = [];
        if (params.extract_addresses !== false) {
            for (const m of text.matchAll(/\d{1,5}\s+[A-Za-z0-9.\s]{3,40}\s(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Drive|Dr|Ln|Lane|Way|Suite|Ste)\b[^\n]{0,40}/gi)) {
                addresses.push(m[0].trim());
            }
        }
        return {
            url: params.url,
            emails: Array.from(emails),
            phones: Array.from(phones),
            addresses: Array.from(new Set(addresses)).slice(0, 10),
        };
    }
    finally {
        await browser.close();
    }
}
export async function extractSocials(params) {
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage();
        await page.goto(params.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
        const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map((a) => a.href));
        const PLATFORMS = {
            twitter: /(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+/i,
            linkedin: /linkedin\.com\/(?:in|company)\/[a-zA-Z0-9_-]+/i,
            github: /github\.com\/[a-zA-Z0-9_-]+/i,
            instagram: /instagram\.com\/[a-zA-Z0-9_.]+/i,
            facebook: /facebook\.com\/[a-zA-Z0-9_.]+/i,
            youtube: /youtube\.com\/(?:@|channel\/|c\/)[a-zA-Z0-9_-]+/i,
            tiktok: /tiktok\.com\/@[a-zA-Z0-9_.]+/i,
            discord: /discord\.(?:gg|com\/invite)\/[a-zA-Z0-9-]+/i,
            dribbble: /dribbble\.com\/[a-zA-Z0-9_-]+/i,
            behance: /behance\.net\/[a-zA-Z0-9_-]+/i,
        };
        const allowed = params.platforms?.length ? new Set(params.platforms.map((p) => p.toLowerCase())) : null;
        const found = {};
        for (const h of hrefs) {
            for (const [name, rx] of Object.entries(PLATFORMS)) {
                if (allowed && !allowed.has(name))
                    continue;
                if (rx.test(h)) {
                    found[name] = Array.from(new Set([...(found[name] || []), h]));
                }
            }
        }
        return { url: params.url, socials: found };
    }
    finally {
        await browser.close();
    }
}
export async function searchWeb(params) {
    const limit = Math.min(Math.max(params.limit ?? 8, 1), 20);
    // Optional Serper API if user has SERPER_API_KEY in env
    if (process.env.SERPER_API_KEY) {
        try {
            const res = await fetch('https://google.serper.dev/search', {
                method: 'POST',
                headers: { 'X-API-KEY': process.env.SERPER_API_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify({ q: params.query, num: limit }),
            });
            if (res.ok) {
                const j = (await res.json());
                return {
                    query: params.query,
                    engine: 'serper',
                    results: (j.organic || []).slice(0, limit).map((o, i) => ({
                        rank: i + 1,
                        title: o.title,
                        url: o.link,
                        snippet: o.snippet || '',
                    })),
                };
            }
        }
        catch { }
    }
    // Zero-key DuckDuckGo HTML fallback
    const klParam = params.lang && params.lang !== 'en' ? `&kl=${encodeURIComponent(params.lang)}` : '';
    const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(params.query)}${klParam}`;
    const res = await fetch(ddgUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36' },
    });
    const html = await res.text();
    const results = [];
    const blocks = html.split('class="result__body"').slice(1);
    for (const b of blocks) {
        if (results.length >= limit)
            break;
        const linkMatch = b.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        if (!linkMatch)
            continue;
        let rawHref = linkMatch[1].replace(/&amp;/g, '&');
        const uddg = rawHref.match(/[?&]uddg=([^&]+)/);
        if (uddg)
            rawHref = decodeURIComponent(uddg[1]);
        const title = linkMatch[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        const snipMatch = b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>|class="result__snippet"[^>]*>([\s\S]*?)<\/div>/i);
        const snippet = (snipMatch?.[1] || snipMatch?.[2] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        if (rawHref.startsWith('http')) {
            results.push({ rank: results.length + 1, title, url: rawHref, snippet });
        }
    }
    return {
        query: params.query,
        engine: 'duckduckgo',
        results,
        ...(results.length === 0 ? { warning: 'DuckDuckGo returned 0 results (may be rate-limited; set SERPER_API_KEY for guaranteed results).' } : {}),
    };
}
export async function searchDeep(params) {
    const maxResults = Math.min(Math.max(params.max_results ?? 4, 1), 8);
    const search = await searchWeb({ query: params.query, limit: maxResults });
    const urls = search.results.map((r) => r.url);
    const scraped = await batchScrape({ urls, batch_size: 3, format: 'markdown' });
    return {
        query: params.query,
        engine: search.engine,
        results: search.results.map((r, i) => {
            const s = scraped.results[i];
            const text = String(s?.data?.content || '');
            return {
                ...r,
                scrapedOk: Boolean(s?.ok),
                content: params.detail === 'full' ? text.slice(0, 12000) : text.slice(0, 2500),
            };
        }),
    };
}
