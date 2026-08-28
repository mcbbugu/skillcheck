---
name: skillcheck
description: use this when reviewing or generating a SKILL.md so the Agent Skills spec (name, description, folder) is valid before you ship
---

# skillcheck

Lint `SKILL.md` files.

```bash
npx tsx src/cli.ts path/to/SKILL.md
npx tsx src/cli.ts demo
npx tsx src/cli.ts . --json
```

Fix every `error`. Treat `warn` as the next edit: say WHEN to use the skill, keep the body short, match `name` to the folder.
