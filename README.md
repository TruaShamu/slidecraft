# slidecraft

A slide-generation workspace centered on **slidecraft**: an orchestration skill that turns source material into polished presentation outputs (PPTX or HTML).

This repo adds value via new **pipeline design + execution discipline**:
- staged workflow (ingest → story → content approval → render)
- factual grounding via extracted artifacts
- reusable PPTX helper primitives
- practical quality checks and iteration loop

## What this repo contains

- `.skills/slidecraft/SKILL.md` — end-to-end deck orchestration rules
- `_helpers.cjs` — reusable PPTX slide builder helpers for PptxGenJS
- `check-contrast.js` — WCAG contrast utility
- `_build_html.cjs`, `_html_shell.html` — HTML slide generation support
- `tools/pdf-assets/extract_pdf_assets.py` — PDF asset extraction helper
- `output/` — generated deck artifacts

## Core workflow (slidecraft)

1. **Ingest source** and extract facts into structured working files
2. **Build story outline** and confirm direction
3. **Draft full slide text** and get approval before rendering
4. **Render** to PPTX (default) or HTML
5. **QA + iterate**

The skill is designed to keep numbers traceable, separate source-backed vs editorial additions, and support fast refinements.

## Working directory convention

Per-deck artifacts should live under:

- `output/<deck-slug>/work/` — intermediate files (`_source.md`, `_facts.md`, `_story.md`, `_content.md`, `_render.cjs`)
- `output/<deck-slug>/final/` — final deliverables

This avoids cross-project collisions and keeps the repo clean.

## Quick start

### Prerequisites

- Node.js 18+
- Python 3.10+ (for PDF asset tools)

### Typical commands

```bash
# Run contrast check
node check-contrast.js 1e1e1e f5f5f5

# (Optional) PDF asset extraction
python tools/pdf-assets/extract_pdf_assets.py
```

Rendering is typically driven by generated scripts in each deck workspace, for example:

```bash
node output/<deck-slug>/work/_render.cjs
```

## Design goals

- **Accuracy first**: no invented metrics; source-traceable content
- **Presenter-friendly**: concise on-slide text, depth in notes
- **Reusable system**: helper primitives for speed, custom rendering when needed
- **Clean operations**: per-project artifact isolation and explicit iteration flow

## Dependencies

This project uses these upstream repositories:

- https://github.com/anthropics/skills for PPTX and theme-factory skills
- https://github.com/zarazhangrui/frontend-slides for frontend-slides skills

## License

MIT — see the [LICENSE](LICENSE) file.
