import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildEmpiricalCraftModel } from '../design/craftPlaybook.js';
import { compileSystemBrain } from '../design/systemBrain.js';
import { compileVaultLibrary } from '../design/vaultLibrary.js';

const execFileAsync = promisify(execFile);
const SITECRAFT_CLI = process.env.SITECRAFT_CLI || '/home/boxd/sitecraft/dist/cli.js';
const NODE_BIN = process.execPath;

function assertSafePublicUrl(rawUrl: string): URL {
  if (!/^https?:\/\//i.test(rawUrl)) {
    throw new Error(`captureReferenceViaSitecraft requires an http(s):// URL, got: ${rawUrl}`);
  }
  const parsed = new URL(rawUrl);
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    throw new Error(`Blocked non-public capture host '${host}' for SSRF safety.`);
  }
  return parsed;
}

function parseJsonSafe(stdout: string, stderr: string, label: string): unknown {
  try {
    return JSON.parse(stdout);
  } catch (err) {
    throw new Error(
      `SiteCraft '${label}' returned invalid JSON: ${err instanceof Error ? err.message : String(err)}\nstderr: ${stderr.slice(0, 400)}`
    );
  }
}

/**
 * Native Graple -> SiteCraft bridge.
 * Delegates live Playwright/WebGL captures and Vault indexing to SiteCraft
 * without duplicating browser or capture plumbing inside Graple.
 */
async function refreshGrapleModels(): Promise<void> {
  // compileSystemBrain() compiles design-dna.json + system-brain.json together
  await compileSystemBrain().catch(() => {});
  await buildEmpiricalCraftModel().catch(() => {});
  await compileVaultLibrary().catch(() => {});
}

export async function syncSitecraftVault(): Promise<unknown> {
  const { stdout, stderr } = await execFileAsync(NODE_BIN, [SITECRAFT_CLI, 'vault', 'reindex'], {
    timeout: 30_000,
  });
  const result = parseJsonSafe(stdout, stderr, 'vault reindex');
  await refreshGrapleModels();
  return result;
}

export async function getSitecraftVaultStats(): Promise<unknown> {
  const { stdout, stderr } = await execFileAsync(NODE_BIN, [SITECRAFT_CLI, 'vault', 'stats'], {
    timeout: 15_000,
  });
  return parseJsonSafe(stdout, stderr, 'vault stats');
}

export async function captureReferenceViaSitecraft(url: string): Promise<{ url: string; summary: unknown }> {
  const parsed = assertSafePublicUrl(url);
  const { stdout, stderr } = await execFileAsync(NODE_BIN, [SITECRAFT_CLI, 'full', parsed.toString()], {
    timeout: 180_000,
    maxBuffer: 8 * 1024 * 1024,
  });
  let summary: unknown;
  try {
    summary = JSON.parse(stdout);
  } catch {
    summary = { raw: stdout.slice(0, 4000), stderr: stderr.slice(0, 500) };
  }
  await refreshGrapleModels();
  return { url: parsed.toString(), summary };
}
