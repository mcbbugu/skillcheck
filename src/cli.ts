#!/usr/bin/env node
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { checkSkillMarkdown, type Report } from "./check.js";

const args = process.argv.slice(2);
if (args.includes("-h") || args.includes("--help") || args.length === 0) {
  console.log(`skillcheck — lint Agent Skills SKILL.md files

Usage:
  skillcheck <path>           file or directory (walks for SKILL.md)
  skillcheck demo             bundled good + bad fixtures
  skillcheck --json <path>
`);
  process.exit(args.length === 0 ? 1 : 0);
}

const json = args.includes("--json");
const targets = args.filter((a) => a !== "--json");
const root = process.cwd();

const files: string[] = [];
for (const t of targets) {
  if (t === "demo") {
    files.push(path.join(root, "demo/good/SKILL.md"), path.join(root, "demo/bad/SKILL.md"));
    continue;
  }
  files.push(...(await collect(path.resolve(root, t))));
}

if (!files.length) {
  console.error("no SKILL.md found");
  process.exit(2);
}

const reports: Report[] = [];
for (const f of files) {
  const text = await readFile(f, "utf8");
  reports.push(checkSkillMarkdown(text, f));
}

if (json) {
  console.log(JSON.stringify(reports, null, 2));
} else {
  for (const r of reports) {
    const mark = r.ok ? "ok" : "FAIL";
    console.log(`${mark}  ${rel(root, r.path)}  errors=${r.errors} warns=${r.warns}`);
    for (const f of r.findings) {
      console.log(`  ${f.severity}  ${f.code}  ${f.message}`);
    }
  }
}

process.exit(reports.some((r) => !r.ok) ? 1 : 0);

function rel(root: string, p: string): string {
  return path.relative(root, p) || p;
}

async function collect(p: string): Promise<string[]> {
  const s = await stat(p);
  if (s.isFile()) return [p];
  const out: string[] = [];
  for (const name of await readdir(p)) {
    if (name === "node_modules" || name === ".git" || name === "dist") continue;
    const child = path.join(p, name);
    const cs = await stat(child);
    if (cs.isDirectory()) out.push(...(await collect(child)));
    else if (name === "SKILL.md") out.push(child);
  }
  return out;
}
