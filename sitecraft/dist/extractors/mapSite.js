import { launchCraftBrowser } from '../utils/launchBrowser.js';
export async function mapSiteRoutes(targetUrl, maxUrls = 100, includeExternal = false) {
    const origin = new URL(targetUrl).origin;
    let robotsTxt = null;
    const sitemapQueue = [];
    const seenSitemaps = new Set();
    const urlSet = new Set();
    const externalSet = new Set();
    // 1. Check robots.txt
    try {
        const res = await fetch(`${origin}/robots.txt`);
        if (res.ok) {
            robotsTxt = await res.text();
            for (const line of robotsTxt.split(/\r?\n/)) {
                const m = line.match(/^sitemap:\s*(\S+)/i);
                if (m)
                    sitemapQueue.push(m[1].trim());
            }
        }
    }
    catch {
        // ignore
    }
    if (sitemapQueue.length === 0) {
        sitemapQueue.push(`${origin}/sitemap.xml`);
    }
    // 2. Parse sitemap.xml + nested <sitemapindex> child sitemaps (up to 10 sitemap files)
    let fromSitemap = false;
    while (sitemapQueue.length > 0 && seenSitemaps.size < 10 && urlSet.size < maxUrls) {
        const sm = sitemapQueue.shift();
        if (seenSitemaps.has(sm))
            continue;
        seenSitemaps.add(sm);
        try {
            const res = await fetch(sm);
            if (!res.ok)
                continue;
            const xml = await res.text();
            const isIndex = /<sitemapindex\b/i.test(xml);
            const matches = xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi);
            for (const m of matches) {
                const loc = m[1].trim().replace(/&amp;/g, '&');
                if (isIndex && /\.xml(\?|$)/i.test(loc)) {
                    if (!seenSitemaps.has(loc))
                        sitemapQueue.push(loc);
                    continue;
                }
                if (urlSet.size >= maxUrls)
                    break;
                if (loc.startsWith(origin)) {
                    urlSet.add(loc);
                    fromSitemap = true;
                }
                else if (includeExternal && /^https?:\/\//i.test(loc)) {
                    externalSet.add(loc);
                }
            }
        }
        catch {
            // ignore
        }
    }
    // 3. Also crawl rendered links on targetUrl (catches SPAs without full sitemaps)
    let fromLinks = false;
    const { browser } = await launchCraftBrowser({ headless: true });
    try {
        const page = await browser.newPage();
        await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 25000 }).catch(() => { });
        await page.waitForTimeout(1000);
        const links = await page.evaluate((orig) => {
            const internal = new Set();
            const external = new Set();
            for (const a of Array.from(document.querySelectorAll('a[href]'))) {
                const href = a.getAttribute('href') || '';
                if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:'))
                    continue;
                try {
                    const u = new URL(href, orig);
                    if (u.origin === orig)
                        internal.add(u.origin + u.pathname);
                    else if (/^https?:$/.test(u.protocol))
                        external.add(u.href);
                }
                catch { }
            }
            return { internal: Array.from(internal), external: Array.from(external) };
        }, origin);
        for (const l of links.internal) {
            if (urlSet.size >= maxUrls)
                break;
            if (!urlSet.has(l)) {
                urlSet.add(l);
                fromLinks = true;
            }
        }
        if (includeExternal) {
            for (const ext of links.external) {
                if (externalSet.size >= maxUrls)
                    break;
                externalSet.add(ext);
            }
        }
    }
    finally {
        await browser.close();
    }
    urlSet.add(targetUrl);
    return {
        origin,
        robotsTxt,
        sitemaps: Array.from(seenSitemaps),
        urls: Array.from(urlSet).sort(),
        ...(includeExternal ? { externalUrls: Array.from(externalSet).sort() } : {}),
        source: fromSitemap && fromLinks ? 'both' : fromSitemap ? 'sitemap' : 'links',
    };
}
