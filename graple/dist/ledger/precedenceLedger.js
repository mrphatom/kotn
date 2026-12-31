import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { GRAPLE_CONFLICTS_PATH, GRAPLE_ROOT, GRAPLE_RULES_PATH } from '../paths.js';
const SEVERITY_RANK = {
    contextual: 1,
    warn: 2,
    'hard-block': 3,
};
const ORIGIN_RANK = {
    web: 1,
    skill: 2,
    'motion-assertion': 3,
    empirical: 4,
};
/**
 * Validates regex syntax and rejects obvious catastrophic-backtracking (ReDoS)
 * nested quantifier patterns before a rule can enter the ledger.
 */
export function validateRuleRegex(pattern, flags = 'i') {
    if (pattern.length > 600) {
        throw new Error(`Regex too long (${pattern.length} chars; max 600).`);
    }
    // Detect nested quantifiers like (a+)+, (a*)+, (a|aa)+
    if (/\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*[+*{]/.test(pattern)) {
        throw new Error(`Unsafe nested quantifier (potential ReDoS) in regex: ${pattern}`);
    }
    new RegExp(pattern, flags);
}
async function atomicWriteJson(filePath, data) {
    await ensureDir();
    const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpPath, filePath);
}
export const SEED_RULES = [
    {
        id: 'motif-purple-cyan-hero-slop',
        title: 'Purple/Cyan Glowing Hero + Gradient H1 Slop Combo',
        description: 'Co-occurrence of bg-clip-text gradient display headline with glowing purple/indigo/cyan radial blur blob behind a centered hero.',
        status: 'active',
        severity: 'hard-block',
        detector: {
            kind: 'motif',
            spec: {
                allOf: ['gradient-text-h1', 'glow-blob'],
                message: 'Classic AI-slop hero signature: gradient-clipped H1 paired with ambient glowing blur blob.',
                fix: 'Use a solid high-contrast display color from the site palette and replace blur blobs with real media, crisp geometry, or controlled WebGL lighting.',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-core', origin: 'empirical', ref: 'seed-motif-v1' }],
        empiricalLift: 9.5,
        whenToApply: 'Hero sections on marketing, SaaS, AI, and portfolio sites.',
        avoidWhen: 'Explicit user brand identity requiring iridescent gradient type.',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'motif-eyebrow-pulsing-dot-triple-cards',
        title: 'Pulsing Eyebrow Pill + Identical 3-Card Icon Grid',
        description: 'AI template combo: rounded pill badge with pulsing dot above H1 paired with three identical rounded icon cards.',
        status: 'active',
        severity: 'hard-block',
        detector: {
            kind: 'motif',
            spec: {
                allOf: ['eyebrow-pulsing-dot', 'generic-3-icon-cards'],
                message: 'Overused AI landing-page boilerplate: pulsing status pill paired with symmetric 3-card feature row.',
                fix: 'Break symmetry with varied visual weights (real product frame, editorial split, interactive preview, or numbered specification rows).',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-core', origin: 'empirical', ref: 'seed-motif-v1' }],
        empiricalLift: 8.2,
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'css-non-composited-scroll-anim',
        title: 'Non-Composited Layout Property Animated on Scroll',
        description: 'Animating top/left/right/bottom/width/height/margin directly inside GSAP ScrollTrigger tweens causes jank below 60fps.',
        status: 'active',
        severity: 'hard-block',
        detector: {
            kind: 'css',
            spec: {
                regex: 'gsap\\.(?:to|from|fromTo)\\s*\\([^;]{0,240}\\b(?:top|left|right|bottom|width|height|marginTop|marginLeft)\\s*:[^;]{0,240}scrollTrigger',
                flags: 'i',
                message: 'Non-composited layout property animated inside ScrollTrigger tween; breaks 60fps GPU compositing.',
                fix: 'Animate only transform (translate3d/x/y/scale/rotate), opacity, or clip-path.',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-motion', origin: 'motion-assertion', ref: 'compositor-only' }],
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'ast-emoji-ui-icons',
        title: 'Emoji Used as UI Icon',
        description: 'Using raw Unicode emojis inside buttons, navbars, badges, or feature card icon slots reads instantly as low-craft AI output.',
        status: 'active',
        severity: 'warn',
        detector: {
            kind: 'ast',
            spec: {
                regex: '<(button|h[1-6]|span|a)[^>]*>[^<]{0,24}[\\u{1F680}\\u{2728}\\u{1F525}\\u{1F4A1}\\u{26A1}\\u{1F3AF}\\u{1F48E}\\u{1F916}\\u{1F6E0}]',
                flags: 'u',
                message: 'Raw emoji used as UI icon or decorative chrome.',
                fix: 'Replace with a crisp Iconify/Lucide vector icon or bespoke SVG mark.',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-core', origin: 'skill', ref: 'design-craft-baseline' }],
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'ast-hollow-ai-marketing-copy',
        title: 'Hollow AI Marketing Cliché Copy',
        description: 'Generic filler phrases that could belong to any startup ("revolutionize your workflow", "unleash the power", "next-generation AI-powered", "seamless experience").',
        status: 'active',
        severity: 'warn',
        detector: {
            kind: 'ast',
            spec: {
                regex: '\\b(revolutionize your|unleash the power of|next-generation ai-powered|supercharge your workflow|elevate your experience|cutting-edge solutions|seamless integration at scale|game-changing platform)\\b',
                flags: 'i',
                message: 'Generic AI marketing cliché copy detected.',
                fix: 'Rewrite with concrete domain nouns, measurable facts, or what the product actually does.',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-core', origin: 'skill', ref: 'anti-slop-copy' }],
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'ast-missing-reduced-motion',
        title: 'GSAP / ScrollTrigger Without Reduced-Motion Guard',
        description: 'Heavy scroll-linked or smooth-scroll motion should respect prefers-reduced-motion for accessibility and comfort.',
        status: 'active',
        severity: 'warn',
        detector: {
            kind: 'ast',
            spec: {
                regex: 'ScrollTrigger\\.create|gsap\\.(?:to|from|fromTo|timeline)\\s*\\([\\s\\S]{0,400}scrollTrigger',
                flags: 'i',
                excludeIfPresent: 'prefers-reduced-motion|gsap\\.matchMedia\\(',
                message: 'ScrollTrigger motion detected without verifying prefers-reduced-motion handling.',
                fix: 'Wrap GSAP scroll choreography in gsap.matchMedia() checking (prefers-reduced-motion: no-preference).',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-motion', origin: 'motion-assertion', ref: 'reduced-motion' }],
        staleAfterDays: 365,
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'css-gradient-text-h1',
        title: 'Gradient-Clipped Headline Text',
        description: 'bg-clip-text text-transparent gradient headlines are heavily overused in AI-generated landing pages; allowed contextually only when matching an intentional brand system.',
        status: 'active',
        severity: 'contextual',
        detector: {
            kind: 'css',
            spec: {
                regex: '(bg-clip-text|background-clip\\s*:\\s*text)[\\s\\S]{0,120}(text-transparent|from-(purple|violet|indigo|fuchsia|pink|cyan))',
                flags: 'i',
                message: 'Gradient-clipped headline text detected (contextual AI tell when unprompted).',
                fix: 'Prefer solid high-contrast display typography unless gradient text is explicitly part of the brand direction.',
            },
        },
        scopes: ['global'],
        sources: [{ name: 'graple-core', origin: 'empirical', ref: 'seed-contextual' }],
        whenToApply: 'When paired with dark neon hero styling or unprompted SaaS landing pages.',
        avoidWhen: 'Explicit holographic/editorial brand identity where gradient text is intentional.',
        updatedAt: new Date().toISOString(),
    },
];
async function ensureDir() {
    await fs.mkdir(GRAPLE_ROOT, { recursive: true });
}
export async function loadRules() {
    try {
        const raw = await fs.readFile(GRAPLE_RULES_PATH, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
export async function saveRules(rules) {
    await atomicWriteJson(GRAPLE_RULES_PATH, rules);
}
export async function loadConflicts() {
    try {
        const raw = await fs.readFile(GRAPLE_CONFLICTS_PATH, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
export async function saveConflicts(conflicts) {
    await atomicWriteJson(GRAPLE_CONFLICTS_PATH, conflicts);
}
export async function initLedger() {
    const existing = await loadRules();
    if (existing.length === 0) {
        await saveRules(SEED_RULES);
        return { totalRules: SEED_RULES.length, seeded: true, refreshed: 0 };
    }
    let refreshed = 0;
    for (const seed of SEED_RULES) {
        const match = existing.find((r) => r.id === seed.id);
        if (!match) {
            existing.push(seed);
            refreshed++;
            continue;
        }
        // Sync newly added detector guards (like excludeIfPresent) without altering status/severity/provenance
        if (seed.detector.spec.excludeIfPresent && !match.detector.spec.excludeIfPresent) {
            match.detector.spec.excludeIfPresent = seed.detector.spec.excludeIfPresent;
            match.staleAfterDays = match.staleAfterDays ?? seed.staleAfterDays;
            match.updatedAt = new Date().toISOString();
            refreshed++;
        }
    }
    if (refreshed > 0)
        await saveRules(existing);
    return { totalRules: existing.length, seeded: false, refreshed };
}
/**
 * Deterministic Precedence Resolver:
 * 1. Web-searched rules ALWAYS land in 'staging' first until calibrated.
 * 2. Empirical human-corpus contradiction demotes 'hard-block' -> 'contextual' unconditionally (even on equal/higher origin).
 * 3. Higher origin rank (empirical > motion-assertion > skill > web) wins severity conflicts, updates detector, and can promote staging -> active.
 * 4. Duplicate rules merge sources & scopes cleanly instead of silently overwriting.
 */
export async function upsertRuleWithPrecedence(incoming, options) {
    if (incoming.detector.spec.regex) {
        validateRuleRegex(incoming.detector.spec.regex, incoming.detector.spec.flags || 'i');
    }
    if (incoming.detector.spec.excludeIfPresent) {
        validateRuleRegex(incoming.detector.spec.excludeIfPresent, 'i');
    }
    const rules = await loadRules();
    const conflicts = await loadConflicts();
    const now = new Date().toISOString();
    const conflictId = (id) => `conflict-${Date.now()}-${crypto.randomUUID().slice(0, 6)}-${id}`;
    const incomingSource = incoming.sources[0] || { name: 'unknown', origin: 'skill', ref: '' };
    const normalized = { ...incoming, updatedAt: now };
    let empiricallyDemoted = false;
    // Guardrail: web-sourced catchers always start in staging
    if (incomingSource.origin === 'web' && !options?.bypassStagingForWeb && normalized.status === 'active') {
        normalized.status = 'staging';
    }
    // Empirical contradiction guardrail: if human winners use this cleanly, demote hard-block -> contextual
    if (options?.humanCleanEvidence && options.humanCleanEvidence.length >= 2 && normalized.severity === 'hard-block') {
        empiricallyDemoted = true;
        const conflict = {
            id: conflictId(normalized.id),
            ruleId: normalized.id,
            existingSource: 'human-winner-corpus',
            incomingSource: incomingSource.name,
            resolution: 'demoted-to-contextual',
            reason: `Demoted from hard-block because ${options.humanCleanEvidence.length} human winner site(s) use it cleanly: ${options.humanCleanEvidence.slice(0, 3).join(', ')}.`,
            timestamp: now,
        };
        normalized.severity = 'contextual';
        normalized.status = 'demoted';
        normalized.humanCleanExamples = Array.from(new Set([...(normalized.humanCleanExamples || []), ...options.humanCleanEvidence]));
        conflicts.push(conflict);
        await saveConflicts(conflicts);
    }
    const idx = rules.findIndex((r) => r.id === normalized.id);
    if (idx === -1) {
        rules.push(normalized);
        await saveRules(rules);
        const conflict = incomingSource.origin === 'web' && normalized.status === 'staging'
            ? {
                id: conflictId(normalized.id),
                ruleId: normalized.id,
                existingSource: 'staging-policy',
                incomingSource: incomingSource.name,
                resolution: 'staged',
                reason: 'Web-sourced rule placed in staging pending human-vs-slop calibration.',
                timestamp: now,
            }
            : undefined;
        if (conflict) {
            conflicts.push(conflict);
            await saveConflicts(conflicts);
        }
        return { rule: normalized, conflict };
    }
    const existing = rules[idx];
    const existingMaxOrigin = Math.max(...existing.sources.map((s) => ORIGIN_RANK[s.origin] || 1));
    const incomingOrigin = ORIGIN_RANK[incomingSource.origin] || 1;
    // Merge provenance and scopes additively
    const mergedSources = [...existing.sources];
    for (const s of normalized.sources) {
        if (!mergedSources.some((e) => e.name === s.name && e.ref === s.ref)) {
            mergedSources.push(s);
        }
    }
    const mergedScopes = Array.from(new Set([...existing.scopes, ...normalized.scopes]));
    let resolvedSeverity = existing.severity;
    let resolvedStatus = existing.status;
    let resolution = 'merged-sources';
    let reason = `Merged provenance from ${incomingSource.name} into existing rule '${existing.id}'.`;
    if (empiricallyDemoted) {
        resolvedSeverity = 'contextual';
        resolvedStatus = 'demoted';
        resolution = 'demoted-to-contextual';
        reason = `Empirically demoted from '${existing.severity}' to 'contextual' based on ${options.humanCleanEvidence.length} clean human winner(s).`;
    }
    else if (existing.severity !== normalized.severity) {
        if (incomingOrigin > existingMaxOrigin) {
            resolvedSeverity = normalized.severity;
            resolution = SEVERITY_RANK[normalized.severity] > SEVERITY_RANK[existing.severity] ? 'upgraded-severity' : 'demoted-to-contextual';
            reason = `Incoming source '${incomingSource.name}' (${incomingSource.origin}) outranks existing (${existing.sources.map((s) => s.name).join(', ')}); severity set to ${resolvedSeverity}.`;
        }
        else {
            resolvedSeverity = existing.severity;
            resolution = 'kept-existing';
            reason = `Existing rule severity '${existing.severity}' preserved because existing provenance outranks or matches '${incomingSource.name}' (${incomingSource.origin}).`;
        }
    }
    // Higher-origin non-web rule can promote a staged rule and refresh its detector/title/description
    const canUpgradeDefinition = incomingOrigin >= existingMaxOrigin && !empiricallyDemoted;
    if (existing.status === 'staging' && normalized.status === 'active' && incomingOrigin > existingMaxOrigin) {
        resolvedStatus = 'active';
    }
    if (existing.status === 'demoted' && !empiricallyDemoted) {
        resolvedStatus = 'demoted';
    }
    const merged = {
        ...existing,
        title: canUpgradeDefinition ? normalized.title : existing.title,
        description: canUpgradeDefinition ? normalized.description : existing.description,
        detector: canUpgradeDefinition ? normalized.detector : existing.detector,
        severity: resolvedSeverity,
        status: resolvedStatus,
        sources: mergedSources,
        scopes: mergedScopes,
        empiricalLift: normalized.empiricalLift ?? existing.empiricalLift,
        humanCleanExamples: Array.from(new Set([...(existing.humanCleanExamples || []), ...(normalized.humanCleanExamples || [])])),
        whenToApply: existing.whenToApply || normalized.whenToApply,
        avoidWhen: existing.avoidWhen || normalized.avoidWhen,
        updatedAt: now,
    };
    rules[idx] = merged;
    await saveRules(rules);
    const conflict = {
        id: conflictId(merged.id),
        ruleId: merged.id,
        existingSource: existing.sources.map((s) => s.name).join(', '),
        incomingSource: incomingSource.name,
        resolution,
        reason,
        timestamp: now,
    };
    conflicts.push(conflict);
    await saveConflicts(conflicts);
    return { rule: merged, conflict };
}
export async function getActiveRules(scope) {
    const rules = await loadRules();
    return rules.filter((r) => {
        if (r.status !== 'active' && r.status !== 'demoted')
            return false;
        if (!scope)
            return true;
        return r.scopes.includes('global') || r.scopes.includes(scope);
    });
}
export async function promoteStagedRule(ruleId) {
    const rules = await loadRules();
    const target = rules.find((r) => r.id === ruleId);
    if (!target)
        throw new Error(`Rule '${ruleId}' not found.`);
    target.status = 'active';
    target.updatedAt = new Date().toISOString();
    await saveRules(rules);
    return target;
}
