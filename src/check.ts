export type Severity = "error" | "warn";

export type Finding = {
  severity: Severity;
  code: string;
  message: string;
};

export type Report = {
  path: string;
  folder: string | null;
  name: string | null;
  ok: boolean;
  errors: number;
  warns: number;
  findings: Finding[];
};

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function checkSkillMarkdown(text: string, filePath: string): Report {
  const findings: Finding[] = [];
  const folder = parentFolder(filePath);
  const fm = parseFrontmatter(text);

  if (!fm) {
    findings.push({
      severity: "error",
      code: "no-frontmatter",
      message: "SKILL.md must start with YAML frontmatter between --- fences.",
    });
    return finish(filePath, folder, null, findings);
  }

  const name = str(fm.name);
  const description = str(fm.description);

  if (!name) {
    findings.push({ severity: "error", code: "missing-name", message: "frontmatter.name is required." });
  } else {
    if (name.length > 64) {
      findings.push({ severity: "error", code: "name-too-long", message: `name is ${name.length} chars; max 64.` });
    }
    if (!NAME_RE.test(name)) {
      findings.push({
        severity: "error",
        code: "name-format",
        message: "name must be lowercase kebab-case (a-z, 0-9, hyphens).",
      });
    }
    if (folder && folder !== name) {
      findings.push({
        severity: "error",
        code: "name-folder-mismatch",
        message: `name "${name}" does not match folder "${folder}".`,
      });
    }
  }

  if (!description) {
    findings.push({
      severity: "error",
      code: "missing-description",
      message: "frontmatter.description is required (agents use it to decide when to load the skill).",
    });
  } else {
    if (description.length < 40) {
      findings.push({
        severity: "warn",
        code: "description-short",
        message: "description is thin; say WHEN to use the skill, not only what it is.",
      });
    }
    if (description.length > 1024) {
      findings.push({
        severity: "error",
        code: "description-too-long",
        message: `description is ${description.length} chars; keep it under 1024.`,
      });
    }
    if (!/when|if |use this|after |before /i.test(description)) {
      findings.push({
        severity: "warn",
        code: "description-no-when",
        message: 'description should say when to use it (e.g. "use this when …").',
      });
    }
  }

  const body = fm.body.trim();
  if (!body) {
    findings.push({ severity: "error", code: "empty-body", message: "skill body is empty after frontmatter." });
  } else if (body.length > 8000) {
    findings.push({
      severity: "warn",
      code: "body-huge",
      message: "body is very long; put rare detail in sibling files and link them (progressive disclosure).",
    });
  }

  return finish(filePath, folder, name, findings);
}

function finish(path: string, folder: string | null, name: string | null, findings: Finding[]): Report {
  const errors = findings.filter((f) => f.severity === "error").length;
  const warns = findings.filter((f) => f.severity === "warn").length;
  return { path, folder, name, ok: errors === 0, errors, warns, findings };
}

function parentFolder(filePath: string): string | null {
  const parts = filePath.replace(/\\/g, "/").split("/").filter(Boolean);
  if (parts.length < 2) return null;
  return parts[parts.length - 2] ?? null;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function parseFrontmatter(text: string): { name?: string; description?: string; body: string } | null {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return null;
  const raw = m[1] ?? "";
  const body = m[2] ?? "";
  const out: { name?: string; description?: string; body: string } = { body };
  for (const line of raw.split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2] ?? "";
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key === "name") out.name = val;
    if (key === "description") out.description = val;
  }
  return out;
}
