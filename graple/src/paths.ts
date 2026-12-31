import os from 'node:os';
import path from 'node:path';

export const GRAPLE_ROOT = path.join(os.homedir(), '.graple');
export const GRAPLE_RULES_PATH = path.join(GRAPLE_ROOT, 'rules.json');
export const GRAPLE_CONFLICTS_PATH = path.join(GRAPLE_ROOT, 'conflicts.json');
export const GRAPLE_SLOP_CORPUS_DIR = path.join(GRAPLE_ROOT, 'slop-corpus');
export const GRAPLE_BENCHMARK_DIR = path.join(GRAPLE_ROOT, 'benchmark');
export const GRAPLE_MODE_PATH = path.join(GRAPLE_ROOT, 'mode.json');

export const SITECRAFT_VAULT_ROOT = path.join(os.homedir(), '.sitecraft', 'vault');
export const SITECRAFT_VAULT_ENTRIES_DIR = path.join(SITECRAFT_VAULT_ROOT, 'entries');
export const SITECRAFT_VAULT_INDEX_PATH = path.join(SITECRAFT_VAULT_ROOT, 'index.json');
export const SITECRAFT_VAULT_PREFS_PATH = path.join(SITECRAFT_VAULT_ROOT, 'preferences.json');
