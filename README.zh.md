# skillcheck

[English](README.md) · 中文

Agent 靠 SKILL.md 的 name 和 description 决定要不要加载。skillcheck 在提交前按规范检查这个文件。

    npx tsx src/cli.ts path/to/SKILL.md

## 它抓什么

- 没有 frontmatter
- 缺 name 或 description
- name 不是 kebab-case 或和文件夹不一致
- 描述没写什么时候用
- 正文为空或过长

    npx tsx src/cli.ts demo

Node 20+. MIT.
