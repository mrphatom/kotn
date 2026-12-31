export interface SiteMapResult {
    origin: string;
    robotsTxt: string | null;
    sitemaps: string[];
    urls: string[];
    externalUrls?: string[];
    source: 'sitemap' | 'links' | 'both';
}
export declare function mapSiteRoutes(targetUrl: string, maxUrls?: number, includeExternal?: boolean): Promise<SiteMapResult>;
