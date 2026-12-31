import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const CACHE_ROOT = '/tmp/sitecraft-cache';
const JOBS_ROOT = '/tmp/sitecraft-jobs';

function hashKey(namespace: string, key: string): string {
  return crypto.createHash('sha256').update(`${namespace}:${key}`).digest('hex').slice(0, 24);
}

export async function cacheGet<T>(namespace: string, key: string, maxAgeMs = 10 * 60 * 1000): Promise<T | null> {
  try {
    const file = path.join(CACHE_ROOT, namespace, `${hashKey(namespace, key)}.json`);
    const stat = await fs.stat(file);
    if (Date.now() - stat.mtimeMs > maxAgeMs) return null;
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(namespace: string, key: string, value: unknown): Promise<void> {
  try {
    const dir = path.join(CACHE_ROOT, namespace);
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${hashKey(namespace, key)}.json`);
    await fs.writeFile(file, JSON.stringify({ key, cachedAt: new Date().toISOString(), value }), 'utf8');
  } catch {
    // ignore cache write error
  }
}

export async function cacheInvalidate(namespace?: string, url?: string): Promise<{ cleared: number; scope: string }> {
  let cleared = 0;
  try {
    if (namespace && url) {
      const file = path.join(CACHE_ROOT, namespace, `${hashKey(namespace, url)}.json`);
      await fs.rm(file, { force: true });
      return { cleared: 1, scope: `${namespace}:${url}` };
    }
    if (namespace) {
      const dir = path.join(CACHE_ROOT, namespace);
      const files = await fs.readdir(dir).catch(() => []);
      cleared = files.length;
      await fs.rm(dir, { recursive: true, force: true });
      return { cleared, scope: namespace };
    }
    const entries = await fs.readdir(CACHE_ROOT).catch(() => []);
    for (const e of entries) {
      const sub = await fs.readdir(path.join(CACHE_ROOT, e)).catch(() => []);
      cleared += sub.length;
    }
    await fs.rm(CACHE_ROOT, { recursive: true, force: true });
    return { cleared, scope: 'all' };
  } catch {
    return { cleared, scope: namespace || 'all' };
  }
}

export async function saveJobResult(jobId: string, payload: Record<string, unknown>): Promise<string> {
  await fs.mkdir(JOBS_ROOT, { recursive: true });
  const file = path.join(JOBS_ROOT, `${jobId.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`);
  await fs.writeFile(file, JSON.stringify(payload, null, 2), 'utf8');
  return file;
}

export async function loadJobResult(jobId: string): Promise<Record<string, unknown> | null> {
  try {
    const file = path.join(JOBS_ROOT, `${jobId.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`);
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}
