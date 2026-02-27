# slidecraft — Repository Instructions

This is **slidecraft**, a slide deck engine that turns reference materials into polished presentations.

## Project Structure

```
.skills/
  slidecraft/SKILL.md         ← Pipeline orchestration (ingest → vibe → story → content → render)
  pptx/                       ← PPTX rendering (PptxGenJS API, helpers, QA)
  frontend-slides/            ← HTML5 slide rendering (presets, viewport rules)
  theme-factory/              ← Theme generation and showcase
  pdf-assets/                 ← PDF image extraction

_helpers.cjs                ← Reusable PPTX slide builder functions
check-contrast.js           ← WCAG contrast ratio checker
preferences.md              ← User preferences (persists across sessions)
lessons.md                  ← Lessons learned from past decks (persists across sessions)
```

## When Making Presentations

Read `.skills/slidecraft/SKILL.md` — it contains the full pipeline, rules, and working file conventions.

## When Editing Helper Scripts or Tools

Standard Node.js conventions. `package.json` has `"type": "module"` — use `.cjs` extension for CommonJS files. Run `node <script>` to test.
