import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { upsertRuleWithPrecedence } from '../ledger/precedenceLedger.js';
import { GRAPLE_ROOT } from '../paths.js';

export const GRAPLE_LESSONS_PATH = path.join(GRAPLE_ROOT, 'lessons.json');

export type LessonArea =
  | 'color'
  | 'typography'
  | 'layout'
  | 'spacing'
  | 'motion'
  | 'gsap-lenis'
  | 'webgl-3d'
  | 'micro-interaction'
  | 'copy'
  | 'assets'
  | 'general';

export interface LearnedLesson {
  id: string;
  lesson: string;
  mistake?: string;
  fix: string;
  area: LessonArea;
  scopes: string[];
  origin: 'user-correction' | 'self-audit' | 'taste-feedback';
  timesReinforced: number;
  promotedToRuleId?: string;
  createdAt: string;
  updatedAt: string;
}

async function ensureRoot() {
  await fs.mkdir(GRAPLE_ROOT, { recursive: true });
}

async function atomicSave(filePath: string, data: unknown) {
  await ensureRoot();
  const tmp = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, filePath);
}

export async function loadLessons(): Promise<LearnedLesson[]> {
  try {
    const raw = await fs.readFile(GRAPLE_LESSONS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LearnedLesson[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function recordLesson(params: {
  lesson: string;
  fix: string;
  mistake?: string;
  area?: LessonArea;
  scopes?: string[];
  origin?: LearnedLesson['origin'];
  promoteRegex?: string;
  severity?: 'hard-block' | 'warn' | 'contextual';
}): Promise<{ lesson: LearnedLesson; reinforced: boolean; promotedRuleId?: string }> {
  const lessons = await loadLessons();
  const now = new Date().toISOString();
  const normKey = params.lesson.trim().toLowerCase();
  const scopes = params.scopes && params.scopes.length > 0 ? params.scopes : ['global'];
  const area = params.area || 'general';
  const origin = params.origin || 'user-correction';

  const existing = lessons.find((l) => l.lesson.trim().toLowerCase() === normKey);
  if (existing) {
    existing.timesReinforced += 1;
    existing.fix = params.fix || existing.fix;
    existing.mistake = params.mistake || existing.mistake;
    existing.scopes = Array.from(new Set([...existing.scopes, ...scopes]));
    existing.updatedAt = now;
    await atomicSave(GRAPLE_LESSONS_PATH, lessons);
    return { lesson: existing, reinforced: true, promotedRuleId: existing.promotedToRuleId };
  }

  const slug = normKey
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const id = `lesson-${slug || crypto.randomBytes(4).toString('hex')}`;

  let promotedToRuleId: string | undefined;
  if (params.promoteRegex) {
    const ruleId = `learned-${slug || crypto.randomBytes(3).toString('hex')}`;
    const res = await upsertRuleWithPrecedence({
      id: ruleId,
      title: params.lesson.slice(0, 80),
      description: `${params.lesson} (self-learned from ${origin})`,
      status: 'active',
      severity: params.severity || 'warn',
      detector: {
        kind: 'ast',
        spec: {
          regex: params.promoteRegex,
          flags: 'i',
          message: params.lesson,
          fix: params.fix,
        },
      },
      scopes,
      sources: [{ name: `self-learner:${origin}`, origin: 'empirical', ref: id }],
      updatedAt: now,
    });
    promotedToRuleId = res.rule.id;
  }

  const created: LearnedLesson = {
    id,
    lesson: params.lesson.trim(),
    mistake: params.mistake?.trim(),
    fix: params.fix.trim(),
    area,
    scopes,
    origin,
    timesReinforced: 1,
    promotedToRuleId,
    createdAt: now,
    updatedAt: now,
  };

  lessons.push(created);
  await atomicSave(GRAPLE_LESSONS_PATH, lessons);
  return { lesson: created, reinforced: false, promotedRuleId: promotedToRuleId };
}

export async function getRelevantLessons(scope?: string, area?: LessonArea): Promise<LearnedLesson[]> {
  const lessons = await loadLessons();
  return lessons
    .filter((l) => {
      const scopeOk = !scope || l.scopes.includes('global') || l.scopes.includes(scope);
      const areaOk = !area || l.area === area;
      return scopeOk && areaOk;
    })
    .sort((a, b) => b.timesReinforced - a.timesReinforced || b.updatedAt.localeCompare(a.updatedAt));
}
