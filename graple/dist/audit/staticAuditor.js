import fs from 'node:fs/promises';
import { extractFeaturesFromCode } from '../corpus/ingest.js';
import { getActiveRules, initLedger } from '../ledger/precedenceLedger.js';
import { checkMotionFailureModes } from '../motion/assertions.js';
import { GRAPLE_MODE_PATH } from '../paths.js';
async function getActiveBuildMode() {
    try {
        const raw = await fs.readFile(GRAPLE_MODE_PATH, 'utf8');
        const parsed = JSON.parse(raw);
        return parsed.mode || 'original';
    }
    catch {
        return 'original';
    }
}
function stripCommentsPreservingLines(code) {
    // Strip HTML comments, block comments, and line comments while keeping line numbers aligned.
    // Leaves URLs (https://) intact by only matching // at start of line or after whitespace/semicolon.
    return code
        .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[\s;])\/\/[^\n]*/gm, (m, prefix) => prefix + ' '.repeat(m.length - prefix.length));
}
function findLineNumber(content, matchIndex) {
    let line = 1;
    for (let i = 0; i < matchIndex && i < content.length; i++) {
        if (content.charCodeAt(i) === 10)
            line++;
    }
    return line;
}
export async function auditCodeContent(params) {
    if (!params.ignoreMode) {
        const mode = await getActiveBuildMode();
        if (mode === 'clone' || mode === 'mirror') {
            return {
                passed: true,
                bypassed: true,
                mode,
                hardBlockCount: 0,
                warnCount: 0,
                contextualCount: 0,
                issues: [],
                featuresDetected: [],
            };
        }
    }
    await initLedger();
    const rules = await getActiveRules(params.scope);
    const cleanCode = stripCommentsPreservingLines(params.code);
    const featuresDetected = extractFeaturesFromCode(cleanCode);
    const featureSet = new Set(featuresDetected);
    const issues = [];
    for (const rule of rules) {
        if (rule.detector.kind === 'motif') {
            const allOf = rule.detector.spec.allOf || [];
            const anyOf = rule.detector.spec.anyOf || [];
            const allMatch = allOf.length === 0 || allOf.every((f) => featureSet.has(f));
            const anyMatch = anyOf.length === 0 || anyOf.some((f) => featureSet.has(f));
            if ((allOf.length > 0 || anyOf.length > 0) && allMatch && anyMatch) {
                issues.push({
                    ruleId: rule.id,
                    severity: rule.severity,
                    file: params.file,
                    excerpt: `Co-occurring slop motif: ${[...allOf, ...anyOf].join(' + ')}`,
                    message: rule.detector.spec.message || rule.description,
                    fix: rule.detector.spec.fix,
                    source: rule.sources.map((s) => s.name).join(', '),
                });
            }
            continue;
        }
        if (rule.detector.spec.regex) {
            try {
                if (rule.detector.spec.excludeIfPresent) {
                    const ex = new RegExp(rule.detector.spec.excludeIfPresent, 'i');
                    if (ex.test(cleanCode))
                        continue;
                }
                const rx = new RegExp(rule.detector.spec.regex, rule.detector.spec.flags || 'i');
                const m = rx.exec(cleanCode);
                if (m) {
                    issues.push({
                        ruleId: rule.id,
                        severity: rule.severity,
                        file: params.file,
                        line: findLineNumber(cleanCode, m.index),
                        excerpt: m[0].replace(/\s+/g, ' ').slice(0, 120),
                        message: rule.detector.spec.message || rule.description,
                        fix: rule.detector.spec.fix,
                        source: rule.sources.map((s) => s.name).join(', '),
                    });
                }
            }
            catch (err) {
                issues.push({
                    ruleId: rule.id,
                    severity: 'warn',
                    file: params.file,
                    excerpt: rule.detector.spec.regex.slice(0, 80),
                    message: `Invalid rule regex in '${rule.id}': ${err instanceof Error ? err.message : String(err)}`,
                    fix: 'Fix or disable this rule in ~/.graple/rules.json.',
                    source: 'graple-auditor',
                });
            }
        }
    }
    // Always include deterministic motion failure-mode checks
    issues.push(...checkMotionFailureModes(cleanCode, params.file));
    const hardBlockCount = issues.filter((i) => i.severity === 'hard-block').length;
    const warnCount = issues.filter((i) => i.severity === 'warn').length;
    const contextualCount = issues.filter((i) => i.severity === 'contextual').length;
    return {
        passed: hardBlockCount === 0,
        hardBlockCount,
        warnCount,
        contextualCount,
        issues,
        featuresDetected,
    };
}
