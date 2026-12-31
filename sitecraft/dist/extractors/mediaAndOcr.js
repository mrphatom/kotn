import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import * as XLSX from 'xlsx';
import Tesseract from 'tesseract.js';
const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
async function loadBuffer(urlOrPath) {
    if (/^https?:\/\//i.test(urlOrPath)) {
        const res = await fetch(urlOrPath, { redirect: 'follow' });
        if (!res.ok)
            throw new Error(`HTTP ${res.status} fetching ${urlOrPath}`);
        return Buffer.from(await res.arrayBuffer());
    }
    return fs.readFile(urlOrPath);
}
function isPngBuffer(buf) {
    return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
}
async function ensurePngBuffer(buf) {
    if (isPngBuffer(buf))
        return buf;
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const tmpIn = `/tmp/sc-conv-in-${stamp}.img`;
    const tmpOut = `/tmp/sc-conv-out-${stamp}.png`;
    await fs.writeFile(tmpIn, buf);
    try {
        await execFileAsync('python3', [
            '-c',
            'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGBA").save(sys.argv[2], "PNG")',
            tmpIn,
            tmpOut,
        ]);
        return await fs.readFile(tmpOut);
    }
    finally {
        await fs.rm(tmpIn, { force: true });
        await fs.rm(tmpOut, { force: true });
    }
}
/**
 * Pixel-by-pixel image comparison using pixelmatch (supports PNG, JPEG, WebP via local paths or remote URLs).
 */
export async function compareScreenshots(params) {
    const [rawA, rawB] = await Promise.all([loadBuffer(params.before_url), loadBuffer(params.after_url)]);
    const [bufA, bufB] = await Promise.all([ensurePngBuffer(rawA), ensurePngBuffer(rawB)]);
    const imgA = PNG.sync.read(bufA);
    let imgB = PNG.sync.read(bufB);
    // Align dimensions if mismatched (safe sys.argv passing)
    if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
        const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const tmpA = `/tmp/sc-cmp-a-${stamp}.png`;
        const tmpB = `/tmp/sc-cmp-b-${stamp}.png`;
        await fs.writeFile(tmpA, bufA);
        await fs.writeFile(tmpB, bufB);
        try {
            await execFileAsync('python3', [
                '-c',
                'import sys; from PIL import Image; a=Image.open(sys.argv[1]).convert("RGBA"); b=Image.open(sys.argv[2]).convert("RGBA").resize(a.size, Image.Resampling.LANCZOS); b.save(sys.argv[2], "PNG")',
                tmpA,
                tmpB,
            ]);
            imgB = PNG.sync.read(await fs.readFile(tmpB));
        }
        finally {
            await fs.rm(tmpA, { force: true });
            await fs.rm(tmpB, { force: true });
        }
    }
    const { width, height } = imgA;
    const diff = new PNG({ width, height });
    const diffPixels = pixelmatch(imgA.data, imgB.data, diff.data, width, height, {
        threshold: params.threshold ?? 0.1,
        includeAA: params.include_aa ?? false,
    });
    const totalPixels = width * height;
    const diffPercent = Number(((diffPixels / Math.max(totalPixels, 1)) * 100).toFixed(3));
    const similarityPercent = Number((100 - diffPercent).toFixed(3));
    let diffImagePath;
    if (params.include_diff_image !== false) {
        diffImagePath = params.out_path || `/tmp/sitecraft-diff-${Date.now()}.png`;
        await fs.writeFile(diffImagePath, PNG.sync.write(diff));
    }
    return {
        before: params.before_url,
        after: params.after_url,
        dimensions: `${width}x${height}`,
        totalPixels,
        diffPixels,
        diffPercent,
        similarityPercent,
        diffImagePath,
    };
}
/**
 * Dominant color histogram quantization from an image URL or local file path.
 */
export async function extractColorPaletteFromImage(params) {
    const buf = await loadBuffer(params.url);
    const tmpFile = `/tmp/sc-pal-${Date.now()}.img`;
    await fs.writeFile(tmpFile, buf);
    const count = params.colors ?? 8;
    const maxDim = params.resize ?? 200;
    try {
        const { stdout } = await execFileAsync('python3', [
            '-c',
            `
import json, sys
from PIL import Image
tmp_file, max_dim, count = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
im = Image.open(tmp_file).convert("RGB")
im.thumbnail((max_dim, max_dim))
q = im.quantize(colors=count, method=Image.Quantize.MEDIANCUT).convert("RGB")
hist = q.getcolors(max_dim * max_dim) or []
total = sum(c for c, _ in hist) or 1
hist.sort(key=lambda x: -x[0])
out = []
for cnt, (r, g, b) in hist[:count]:
    out.append({
        "hex": f"#{r:02X}{g:02X}{b:02X}",
        "rgb": [r, g, b],
        "percent": round((cnt / total) * 100, 2)
    })
print(json.dumps(out))
`,
            tmpFile,
            String(maxDim),
            String(count),
        ]);
        return {
            source: params.url,
            palette: JSON.parse(stdout.trim()),
        };
    }
    finally {
        await fs.rm(tmpFile, { force: true });
    }
}
/**
 * OCR text extraction from an image URL or local file path using Tesseract.js (+ optional Pillow preprocessing).
 */
export async function ocrImage(params) {
    const buf = await loadBuffer(params.url);
    const tmpIn = `/tmp/sc-ocr-in-${Date.now()}.png`;
    let targetPath = tmpIn;
    await fs.writeFile(tmpIn, buf);
    try {
        if (params.preprocess !== false) {
            const tmpProc = `/tmp/sc-ocr-proc-${Date.now()}.png`;
            try {
                await execFileAsync('python3', [
                    '-c',
                    `import sys
from PIL import Image, ImageOps, ImageEnhance, ImageFilter
im = Image.open(sys.argv[1]).convert("L")
im = ImageOps.autocontrast(im)
im = ImageEnhance.Contrast(im).enhance(1.6)
im = im.filter(ImageFilter.SHARPEN)
im.save(sys.argv[2], "PNG")`,
                    tmpIn,
                    tmpProc,
                ]);
                targetPath = tmpProc;
            }
            catch {
                targetPath = tmpIn;
            }
        }
        const res = await Tesseract.recognize(targetPath, params.language || 'eng');
        const lines = res.data.text
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);
        return {
            source: params.url,
            language: params.language || 'eng',
            confidence: Number((res.data.confidence || 0).toFixed(1)),
            text: res.data.text.trim(),
            lines,
        };
    }
    finally {
        await fs.rm(tmpIn, { force: true });
        if (targetPath !== tmpIn)
            await fs.rm(targetPath, { force: true });
    }
}
/**
 * Pure structural PDF text extraction (no OCR) using pdf-parse.
 */
export async function parsePdfDocument(params) {
    const buf = await loadBuffer(params.url);
    const pdfParseMod = require('pdf-parse');
    if (typeof pdfParseMod === 'function') {
        const parsed = await pdfParseMod(buf, params.max_pages ? { max: params.max_pages } : undefined);
        return {
            source: params.url,
            pages: parsed.numpages,
            info: parsed.info || {},
            text: (parsed.text || '').trim(),
        };
    }
    if (pdfParseMod.default && typeof pdfParseMod.default === 'function') {
        const parsed = await pdfParseMod.default(buf, params.max_pages ? { max: params.max_pages } : undefined);
        return {
            source: params.url,
            pages: parsed.numpages,
            info: parsed.info || {},
            text: (parsed.text || '').trim(),
        };
    }
    if (pdfParseMod.PDFParse) {
        const parser = new pdfParseMod.PDFParse({ data: buf });
        const textRes = await parser.getText();
        return {
            source: params.url,
            pages: textRes.total || 0,
            info: {},
            text: (textRes.text || '').trim(),
        };
    }
    throw new Error('Unsupported pdf-parse module export shape');
}
/**
 * OCR a PDF document (falls back cleanly to structural text + pdftoppm page rasterization when available).
 */
export async function ocrDocument(params) {
    const buf = await loadBuffer(params.url);
    const tmpDir = `/tmp/sc-pdf-ocr-${Date.now()}`;
    await fs.mkdir(tmpDir, { recursive: true });
    const pdfPath = path.join(tmpDir, 'doc.pdf');
    await fs.writeFile(pdfPath, buf);
    try {
        const maxPages = params.max_pages ?? 5;
        try {
            await execFileAsync('pdftoppm', ['-png', '-r', '180', '-f', '1', '-l', String(maxPages), pdfPath, path.join(tmpDir, 'page')]);
            const files = (await fs.readdir(tmpDir)).filter((f) => f.endsWith('.png')).sort();
            const pages = [];
            for (const f of files) {
                const ocr = await ocrImage({
                    url: path.join(tmpDir, f),
                    language: params.language,
                    preprocess: params.preprocess,
                });
                pages.push({ page: f, confidence: ocr.confidence, text: ocr.text });
            }
            return { source: params.url, method: 'pdftoppm+tesseract', pages };
        }
        catch {
            const structural = await parsePdfDocument({ url: pdfPath, max_pages: maxPages });
            return {
                source: params.url,
                method: 'pdf-parse-fallback (install poppler-utils for scanned PDF rasterization)',
                pages: [{ page: 'all', confidence: 100, text: structural.text }],
            };
        }
    }
    finally {
        await fs.rm(tmpDir, { recursive: true, force: true });
    }
}
/**
 * Download and parse CSV, XLSX, or Google Sheets URLs via SheetJS (xlsx).
 */
export async function analyzeSpreadsheet(params) {
    let fetchUrl = params.url;
    const gsheetMatch = fetchUrl.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (gsheetMatch && !fetchUrl.includes('/export')) {
        fetchUrl = `https://docs.google.com/spreadsheets/d/${gsheetMatch[1]}/export?format=xlsx`;
    }
    const buf = await loadBuffer(fetchUrl);
    const wb = XLSX.read(buf, { type: 'buffer' });
    const maxRows = params.max_rows ?? 25;
    const sheets = wb.SheetNames.map((name) => {
        const ws = wb.Sheets[name];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
        return {
            name,
            rowCount: rows.length,
            columnCount: headers.length,
            headers,
            sampleRows: rows.slice(0, maxRows),
        };
    });
    return {
        source: params.url,
        sheetCount: sheets.length,
        sheets,
    };
}
