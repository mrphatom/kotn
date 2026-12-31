import path from 'node:path';
const DEFAULT_LADDER = [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
];
export async function captureResponsiveLadder(page, screenshotDir, ladder = DEFAULT_LADDER) {
    const snapshots = [];
    for (const vp of ladder) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(550);
        const shotPath = path.join(screenshotDir, `responsive-${vp.width}x${vp.height}.png`);
        await page.screenshot({ path: shotPath, fullPage: false });
        const data = await page.evaluate(() => {
            const overflowX = document.documentElement.scrollWidth > window.innerWidth + 1;
            const scrollHeight = document.body.scrollHeight;
            const nodes = Array.from(document.querySelectorAll('header, nav, h1, h2, main > section, footer')).slice(0, 14);
            const landmarkDiffs = nodes.map((el) => {
                const cs = getComputedStyle(el);
                const rect = el.getBoundingClientRect();
                const id = el.id ? `#${el.id}` : '';
                return {
                    selector: `${el.tagName.toLowerCase()}${id}`,
                    display: cs.display,
                    flexDirection: cs.flexDirection,
                    gridTemplateColumns: cs.gridTemplateColumns,
                    fontSize: cs.fontSize,
                    width: Math.round(rect.width),
                    height: Math.round(rect.height),
                };
            });
            return { overflowX, scrollHeight, landmarkDiffs };
        });
        snapshots.push({
            width: vp.width,
            height: vp.height,
            overflowX: data.overflowX,
            scrollHeight: data.scrollHeight,
            screenshot: shotPath,
            landmarkDiffs: data.landmarkDiffs,
        });
    }
    return snapshots;
}
