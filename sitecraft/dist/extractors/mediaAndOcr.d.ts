/**
 * Pixel-by-pixel image comparison using pixelmatch (supports PNG, JPEG, WebP via local paths or remote URLs).
 */
export declare function compareScreenshots(params: {
    before_url: string;
    after_url: string;
    threshold?: number;
    include_aa?: boolean;
    include_diff_image?: boolean;
    out_path?: string;
}): Promise<{
    before: string;
    after: string;
    dimensions: string;
    totalPixels: number;
    diffPixels: number;
    diffPercent: number;
    similarityPercent: number;
    diffImagePath: string | undefined;
}>;
/**
 * Dominant color histogram quantization from an image URL or local file path.
 */
export declare function extractColorPaletteFromImage(params: {
    url: string;
    colors?: number;
    resize?: number;
}): Promise<{
    source: string;
    palette: any;
}>;
/**
 * OCR text extraction from an image URL or local file path using Tesseract.js (+ optional Pillow preprocessing).
 */
export declare function ocrImage(params: {
    url: string;
    language?: string;
    preprocess?: boolean;
}): Promise<{
    source: string;
    language: string;
    confidence: number;
    text: string;
    lines: string[];
}>;
/**
 * Pure structural PDF text extraction (no OCR) using pdf-parse.
 */
export declare function parsePdfDocument(params: {
    url: string;
    max_pages?: number;
}): Promise<{
    source: string;
    pages: number;
    info: Record<string, unknown>;
    text: string;
}>;
/**
 * OCR a PDF document (falls back cleanly to structural text + pdftoppm page rasterization when available).
 */
export declare function ocrDocument(params: {
    url: string;
    language?: string;
    max_pages?: number;
    preprocess?: boolean;
}): Promise<{
    source: string;
    method: string;
    pages: {
        page: string;
        confidence: number;
        text: string;
    }[];
}>;
/**
 * Download and parse CSV, XLSX, or Google Sheets URLs via SheetJS (xlsx).
 */
export declare function analyzeSpreadsheet(params: {
    url: string;
    max_rows?: number;
}): Promise<{
    source: string;
    sheetCount: number;
    sheets: {
        name: string;
        rowCount: number;
        columnCount: number;
        headers: string[];
        sampleRows: Record<string, unknown>[];
    }[];
}>;
