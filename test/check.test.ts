import assert from "node:assert/strict";
import test from "node:test";
import { checkSkillMarkdown } from "../src/check.ts";

const good = `---
name: skillcheck
description: use this when reviewing a SKILL.md before shipping an Agent Skill
---

# Skillcheck
Run the CLI on the file.
`;

test("good skill passes", () => {
  const r = checkSkillMarkdown(good, "skills/skillcheck/SKILL.md");
  assert.equal(r.ok, true);
  assert.equal(r.errors, 0);
});

test("missing frontmatter fails", () => {
  const r = checkSkillMarkdown("# hi\n", "skills/skillcheck/SKILL.md");
  assert.equal(r.ok, false);
  assert.ok(r.findings.some((f) => f.code === "no-frontmatter"));
});

test("name must match folder", () => {
  const r = checkSkillMarkdown(good, "skills/other/SKILL.md");
  assert.equal(r.ok, false);
  assert.ok(r.findings.some((f) => f.code === "name-folder-mismatch"));
});
