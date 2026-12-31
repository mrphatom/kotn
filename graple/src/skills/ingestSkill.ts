import fs from 'node:fs/promises';
import path from 'node:path';
import { upsertRuleWithPrecedence } from '../ledger/precedenceLedger.js';
import type { GrapleRule, RuleConflict } from '../types.js';

interface CandidatePattern {
  id: string;
  title: string;
  match: RegExp;
  severity: GrapleRule['severity'];
  regex?: string;
  flags?: string;
  fix?: string;
  scopes?: string[];
}

const KNOWN_CRAFT_PATTERNS: CandidatePattern[] = [
  {
    id: 'skill-avoid-default-inter-purple',
    title: 'Avoid Unchosen Inter + Purple SaaS Default',
    match: /\b(purple|indigo|violet)\b[\s\S]{0,60}\b(gradient|glow|default|slop)\b/i,
    severity: 'warn',
    regex: 'from-(purple|violet|indigo)-(500|600)\\s+to-(pink|fuchsia|cyan|blue)-(400|500|600)',
    flags: 'i',
    fix: 'Pick a palette grounded in the product vertical or reference vault instead of purple/indigo/cyan gradient defaults.',
  },
  {
    id: 'skill-avoid-glassmorphism-spam',
    title: 'Unmotivated Stacked Glassmorphism',
    match: /\b(glassmorphism|backdrop-blur|frosted glass)\b/i,
    severity: 'contextual',
    regex: 'backdrop-blur-(xl|2xl|3xl)[\\s\\S]{0,80}bg-white\\/(5|10)',
    flags: 'i',
    fix: 'Limit translucency to 1 floating surface (e.g. sticky navbar) instead of blurring every card.',
  },
  {
    id: 'skill-avoid-generic-card-grid',
    title: 'Uniform Rounded Card Grid Reflex',
    match: /\b(bento|card soup|three cards|3 cards|nested cards|cards inside cards)\b/i,
    severity: 'warn',
    regex: 'rounded-(?:2xl|3xl)[^\\n]{0,120}>[\\s\\S]{0,200}<(?:div|article|section)[^>]{0,160}rounded-(?:2xl|3xl)',
    flags: 'i',
    fix: 'Avoid nesting rounded cards inside rounded cards; flatten hierarchy with whitespace, typography, and single-axis borders.',
  },
  {
    id: 'skill-avoid-generic-font-reflex',
    title: 'Check Generic Font Choice Against Brief',
    match: /\b(Inter|Roboto|Arial|Open Sans|default font)\b/i,
    severity: 'contextual',
    regex: 'font-family\\s*:\\s*[\'"]?(Inter|Roboto|Arial|Open Sans)[\'"]?',
    flags: 'i',
    fix: 'Verify typography matches the vertical using Graple blueprint font pairings from real human references.',
  },
  {
    id: 'skill-avoid-ai-text-tells',
    title: 'Avoid Default AI Copy Cadence & Filler',
    match: /\b(mirrored pairs|items that come in threes|set phrases|big claims|default AI text|buzzword|delve|tapestry|seamless)\b/i,
    severity: 'warn',
    regex: '\\b(delve into|rich tapestry|unlock your potential|seamless experience|in today\'s fast-paced world|game-changer)\\b',
    flags: 'i',
    fix: 'Replace generic marketing copy with plain, concrete, project-specific statements.',
  },
  {
    id: 'skill-avoid-fake-glow-shadow',
    title: 'Avoid Heavy Colored Drop-Shadow Glows',
    match: /\b(glowing blob|neon glow|colored shadow|drop-shadow|ambient glow)\b/i,
    severity: 'warn',
    regex: 'shadow-\\[(0_0_|0px_0px_)[0-9]+px_(rgba\\(|#)|box-shadow\\s*:\\s*0\\s+0\\s+[2-9][0-9]px',
    flags: 'i',
    fix: 'Use one restrained depth cue per surface (hairline border or subtle tonal step) instead of neon glows.',
  },
];

async function collectMarkdownText(targetPath: string): Promise<{ text: string; filesRead: string[] }> {
  const filesRead: string[] = [];
  const chunks: string[] = [];
  const stat = await fs.stat(targetPath);

  if (stat.isFile()) {
    const content = await fs.readFile(targetPath, 'utf8');
    filesRead.push(targetPath);
    chunks.push(content);
  } else if (stat.isDirectory()) {
    const walk = async (dir: string, depth: number) => {
      if (depth > 3) return;
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory() && e.name !== 'node_modules' && e.name !== '.git') {
          await walk(full, depth + 1);
        } else if (e.isFile() && /\.(md|txt|json)$/i.test(e.name)) {
          const content = await fs.readFile(full, 'utf8').catch(() => '');
          if (content.length > 0 && content.length < 300_000) {
            filesRead.push(full);
            chunks.push(content);
          }
        }
      }
    };
    await walk(targetPath, 0);
  }

  return { text: chunks.join('\n\n'), filesRead };
}

export async function ingestSkillIntoLedger(params: {
  skillName: string;
  skillPath: string;
  origin?: 'skill' | 'web';
}): Promise<{
  skillName: string;
  filesRead: string[];
  rulesAddedOrMerged: string[];
  conflicts: RuleConflict[];
  extractedHighlights: string[];
}> {
  const { text, filesRead } = await collectMarkdownText(params.skillPath);
  const rulesAddedOrMerged: string[] = [];
  const conflicts: RuleConflict[] = [];
  const origin = params.origin || 'skill';

  // Extract concise bullet anti-patterns for human-readable traceability
  const extractedHighlights = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^[-*]\s+/.test(l) && /\b(avoid|never|do not|don't|ban|kill|stop|replace)\b/i.test(l))
    .slice(0, 12);

  for (const pat of KNOWN_CRAFT_PATTERNS) {
    if (!pat.match.test(text)) continue;
    const res = await upsertRuleWithPrecedence({
      id: pat.id,
      title: pat.title,
      description: `Ingested from '${params.skillName}' (${filesRead.length} file(s)).`,
      status: origin === 'web' ? 'staging' : 'active',
      severity: pat.severity,
      detector: {
        kind: 'ast',
        spec: {
          regex: pat.regex,
          flags: pat.flags || 'i',
          message: `${pat.title} (source: ${params.skillName})`,
          fix: pat.fix,
        },
      },
      scopes: pat.scopes || ['global'],
      sources: [{ name: params.skillName, origin, ref: params.skillPath }],
      updatedAt: new Date().toISOString(),
    });
    rulesAddedOrMerged.push(res.rule.id);
    if (res.conflict) conflicts.push(res.conflict);
  }

  return { skillName: params.skillName, filesRead, rulesAddedOrMerged, conflicts, extractedHighlights };
}
