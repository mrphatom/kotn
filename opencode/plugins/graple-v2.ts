import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const GRAPLE_MODE_PATH = path.join(os.homedir(), ".graple", "mode.json");
const AUDITOR_PATH = path.join(os.homedir(), "graple", "dist", "audit", "staticAuditor.js");
const UI_FILE_EXT = /\.(tsx|jsx|html|css|scss|vue|svelte|astro)$/i;
const SKIP_PATH = /(^|\/)(node_modules|dist|build|__tests__)(\/|$)|\.(test|spec)\./i;
const MAX_SCAN_BYTES = 200_000;

async function isCloneOrMirrorMode() {
  try {
    const raw = await fs.readFile(GRAPLE_MODE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return parsed.mode === "clone" || parsed.mode === "mirror";
  } catch {
    return false;
  }
}

function appendNotice(result: any, notice: string) {
  if (!result || typeof result !== "object") return result;
  const content = Array.isArray(result.content) ? result.content : [];
  return {
    ...result,
    content: [...content, { type: "text", text: notice }],
  };
}

export default {
  id: "graple-v2-audit",
  async setup(ctx: any) {
    const baseDir = String(ctx?.directory || ctx?.worktree || process.cwd());
    await ctx.tool.hook("execute.after", async (event: any) => {
      try {
        if (event.status !== "completed") return;
        const toolName = String(event.tool || "").toLowerCase();
        if (!["write", "edit", "patch", "apply_patch", "multiedit", "write_file", "edit_file"].includes(toolName)) return;

        const args = event.input || {};
        const rawPath = String(args.filePath || args.path || args.file_path || "");
        if (!rawPath) return;
        const normalized = rawPath.replace(/\\/g, "/");
        if (!UI_FILE_EXT.test(normalized) || SKIP_PATH.test(normalized)) return;
        if (await isCloneOrMirrorMode()) return;

        const filePath = path.isAbsolute(rawPath) ? rawPath : path.resolve(baseDir, rawPath);
        let code = "";
        try {
          code = await fs.readFile(filePath, "utf8");
        } catch {
          code = String(args.content || args.newString || "");
        }
        if (!code || code.length < 20 || code.length > MAX_SCAN_BYTES) return;

        const { auditCodeContent } = await import(AUDITOR_PATH);
        const report = await auditCodeContent({ code, file: filePath });
        if (!report.issues.length) return;

        const blocking = report.issues.filter((issue: any) => issue.severity === "hard-block");
        const lines = report.issues.slice(0, 6).map((issue: any) => {
          const loc = issue.line ? `:${issue.line}` : "";
          const fix = issue.fix ? ` -> Fix: ${issue.fix}` : "";
          return `  [${issue.severity.toUpperCase()}] ${issue.ruleId} (${path.basename(filePath)}${loc}): ${issue.message}${fix}`;
        });
        const header = blocking.length > 0
          ? `[GRAPLE ENGINE — MANDATORY FIX NOTICE (${blocking.length} hard-block, ${report.warnCount} warn)]`
          : `[GRAPLE ENGINE — DESIGN CRAFT NOTICE (${report.warnCount} warn, ${report.contextualCount} contextual)]`;
        const notice = `\n\n${header}\n${lines.join("\n")}\nRun graple_audit_code or fix before final verification.`;
        event.result = appendNotice(event.result, notice);
      } catch {
        // An audit integration failure must never break the user's file operation.
      }
    });
  },
};
