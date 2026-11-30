# `cathrynlavery/diagram-design` Audit & VisuCode Adoption Guide

> **Inspection scope:** Strictly read-only inspection of `cathrynlavery/diagram-design` (`main` branch tarball and raw GitHub files; `791` tracked files total) compared against the local **VisuCode** (`d:\visu-code`, `vibemap` v0.1.0) codebase. No source code in VisuCode was modified.

---

## 1. Executive Summary & Architecture (`cathrynlavery/diagram-design`)

`cathrynlavery/diagram-design` (plugin `v2.6.181`) is a **documentation-first Agent Skill**, not a compiled runtime or web application. Instead of delegating visuals to Mermaid.js, D3, or Chart.js, it instructs AI coding agents (Claude Code/Desktop, Codex, Factory Droid, Qoder, Pi, Cursor, Copilot, Gemini CLI) to hand-author **self-contained HTML + inline `<svg>` files** built from strict design tokens, orthogonal connector rules, complexity budgets, and per-type layout grammars.

```mermaid
flowchart LR
    U["User Prompt or Command"] --> R["SKILL.md Router (< 40 KB)"]
    R --> O["§0 Style-Guide Gate (URL / Skill / Folder / Profile)"]
    R --> SP["9 Semantic Patterns (Behavior First)"]
    R --> T["52 Type Grammars (references/type-*.md)"]
    IMP["External Source (.drawio / .mmd / .excalidraw / .puml)"] --> EXT["Zero-Trust Python IR Extractors"]
    EXT -->|"Normalized Markdown/JSON IR"| R
    O --> GEN["Self-Contained HTML + Inline SVG"]
    SP --> GEN
    T --> GEN
    GEN --> GATE["self_check.py + verify_geometry.py + Taste Gate"]
    GATE --> EXP["export_svg.py / export_png.py / export_pdf.py / --registry"]
```

### How the Pieces Connect
1. **Context-Bounded Router (`skills/diagram-design/SKILL.md`):** Held under a hard `40,000`-byte cap (`33,377` bytes on `main`, enforced LF by `.gitattributes` and ADR 0004). Its frontmatter `description` embeds lexical triggers for all 52 diagram types so hosts activate the skill accurately, while detailed markup, grids, and rules live in `skills/diagram-design/references/`.
2. **Design System & Client Profiles (`style-guide.md`, `onboarding.md`, `profiles.md`):** Separates semantic token roles (`paper`, `paper-2`, `ink`, `ink-strong`, `muted`, `soft`, `rule`, `rule-solid`, `accent`, `accent-tint`, `link`) from hex values. Brand onboarding extracts colors/fonts from a live URL, another skill, or local files and saves isolated profiles in `~/.diagram-design/profiles/<slug>.md` with optional `<project-root>/.diagram-design` marker resolution so plugin updates never wipe customizations.
3. **Zero-Trust Importers (`skills/diagram-design/scripts/*_extract.py`):** Four bounded Python parsers turn `.drawio`/`.drawio.png`/`.drawio.svg`, `.mmd`/`.md`, `.excalidraw`, and `.puml` files into normalized IR digests. Input is strictly **untrusted data** (no JS evaluation, no PlantUML/Mermaid runtime execution, no DTD/entity expansion, no URL/image/click-target following). Agents **redraw** from the IR using `Format × Size × Detail × Audience` dials rather than translating source coordinates or styles.
4. **Cross-Host Distribution (`commands/`, `prompts/`, `.*-plugin/`):** Four native `plugin.json` manifests (Claude, Codex, Factory, Qoder) + three `marketplace.json` files point to the shared `./skills/` root. Version bumps are **forbidden in PRs** and happen automatically post-merge via `.github/workflows/auto-bump.yml` + `scripts/bump-plugin-version.py`.
5. **Executable Quality Bar (`scripts/`):** Instead of trusting subjective review, CI enforces skin/a11y linting (`lint-skin.py`), WCAG contrast + dark-mode polarity checks (`verify-contrast.py`, `verify-skin-polarity.py`), headless Chromium pixel-clip detection (`lint-render.py`), routing/count sync (`verify-docs-sync.py`), orthogonal connector & label-mask geometry (`verify_geometry.py`), and `29` per-type semantic/mathematical verifiers with paired `test-verify-*.py` adversarial fixtures.

---

## 2. Folder Map (`791` Tracked Files on `main`)

| Area | Count | Exact Responsibility |
|---|---:|---|
| Root Governance & Docs | 13 | `.gitattributes`, `.gitignore`, `.maintainer-policy.json`, `AGENTS.md`, `CHANGELOG.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `PRIVACY.md`, `README.md`, `SECURITY.md`, `THIRD_PARTY_LICENSES.md` |
| Root Brand Assets (`assets/`) | 3 | Repository/marketplace logos (`composer-icon.png`, `logo.png`, `logo.svg`) |
| Native Host Manifests | 7 | `.agents/plugins/marketplace.json`, `.claude-plugin/{marketplace,plugin}.json`, `.codex-plugin/plugin.json`, `.factory-plugin/{marketplace,plugin}.json`, `.qoder-plugin/plugin.json` |
| `.github/` Automation & Proof | 50 | `4` workflows, `5` pinned Node/Python CI files, `8` issue/PR templates, CODEOWNERS, FUNDING, dependabot & zizmor config, `1` PR preview JPG, `32` PR visual-proof PNGs |
| `commands/` | 7 | Slash command entrypoints for Claude Code, Factory Droid, and Qoder |
| `prompts/` | 6 | Pi prompt templates (`doctor`, `export-diagram`, `import-excalidraw`, `import-mermaid`, `import-plantuml`, `profile`) |
| `docs/` | 163 | `cookbook.md` (`1`), `docs/adr/` (`21`), `docs/superpowers/` (`2`), `docs/hero/` (`5`), `docs/pr-previews/` (`25`), `docs/screenshots/` (`109`: `54` PNGs + `1` manifest + `53` WebPs + `1` thumbs manifest) |
| `scripts/` (Repo CI & Tooling) | 216 | `6` `build-*.py`, `43` `verify*.py`, `56` `test-*.py`, `13` `fixtures/`, `87` `vendor/icons/`, and `11` helpers/linters/baseline |
| `skills/diagram-design/` | 326 | Core distributable skill: `SKILL.md` (`1`), `references/` (`71`), `scripts/` (`9`), `assets/` (`245`) |

**Total:** `13 + 3 + 7 + 50 + 7 + 6 + 163 + 216 + 326 = 791` tracked files on `main`.

---

## 3. Complete 791-File Path Inventory

Review status legend used below:
- **Read (full)** — entire file retrieved and read
- **Read (excerpt)** — header/contract/key sections inspected via `raw.githubusercontent.com`
- **Inventoried (grouped)** — exact path and byte size verified from the `main` tarball; body not read individually

### 3.1 Root Files, Manifests, Commands & Prompts (`36` files)

| Path | Bytes | Purpose | Review Status |
|---|---:|---|---|
| `.gitattributes` | 217 | Forces LF endings on `SKILL.md` for consistent byte-cap checks | Read (full) |
| `.gitignore` | 48 | Ignores `.claude/`, `.mcp.json`, `__pycache__/`, `*.py[cod]`, `dist/` | Read (full) |
| `.maintainer-policy.json` | 8242 | Authoritative maintainer gates, versioned manifests, Greptile review bar | Read (full) |
| `.agents/plugins/marketplace.json` | 362 | Agents plugin marketplace index pointing to `./` | Read (full) |
| `.claude-plugin/marketplace.json` | 635 | Claude Code marketplace metadata | Read (full) |
| `.claude-plugin/plugin.json` | 977 | Claude Code plugin manifest (`v2.6.181`) | Read (full) |
| `.codex-plugin/plugin.json` | 3568 | Codex & OpenAI plugin directory manifest (`v2.6.181`) | Read (full) |
| `.factory-plugin/marketplace.json` | 116 | Factory Droid marketplace pointer | Read (full) |
| `.factory-plugin/plugin.json` | 977 | Factory Droid plugin manifest (`v2.6.181`) | Read (full) |
| `.qoder-plugin/plugin.json` | 1031 | Qoder plugin manifest (`v2.6.181`) | Read (full) |
| `AGENTS.md` | 2856 | Agent checklist for adding diagram types & unguarded doc updates | Read (full) |
| `CHANGELOG.md` | 11802 | Semver release notes derived from manifest version history | Read (excerpt) |
| `CLAUDE.md` | 11 | Pointer containing `@AGENTS.md` | Read (full) |
| `CODE_OF_CONDUCT.md` | 5658 | Community conduct guidelines | Inventoried |
| `CONTRIBUTING.md` | 51210 | Authoritative contributor guide, gate commands, failure diagnostics | Read (excerpt, lines 1–440) |
| `LICENSE` | 1071 | MIT License | Inventoried |
| `PRIVACY.md` | 3997 | Discloses Google Fonts requests and optional URL fetching | Read (excerpt) |
| `README.md` | 58739 | User guide, host installation instructions, 52-type visual grid | Read (excerpt, lines 1–180) |
| `SECURITY.md` | 1512 | Coordinated private vulnerability disclosure policy | Read (full) |
| `THIRD_PARTY_LICENSES.md` | 3143 | Attributions for Tabler Icons, Simple Icons, log-z/logos | Read (excerpt) |
| `assets/composer-icon.png` | 8447 | Binary PNG icon asset | Inventoried (binary) |
| `assets/logo.png` | 41727 | Binary PNG repository logo | Inventoried (binary) |
| `assets/logo.svg` | 1354 | SVG repository logo | Inventoried |
| `commands/doctor.md` | 1034 | `/doctor` slash command delegating to `references/doctor.md` | Read (full) |
| `commands/export-diagram.md` | 4582 | `/export-diagram` SVG/PNG/PDF/`--registry` command wrapper | Read (excerpt) |
| `commands/import-drawio.md` | 3520 | `/import-drawio` command wrapper | Read (full) |
| `commands/import-excalidraw.md` | 3673 | `/import-excalidraw` command wrapper | Read (excerpt) |
| `commands/import-mermaid.md` | 4041 | `/import-mermaid` command wrapper | Read (full) |
| `commands/import-plantuml.md` | 3573 | `/import-plantuml` command wrapper | Read (excerpt) |
| `commands/profile.md` | 2101 | `/profile` client skin library command wrapper | Inventoried |
| `prompts/doctor.md` | 1076 | Pi prompt template for environment diagnostics | Inventoried |
| `prompts/export-diagram.md` | 3626 | Pi prompt template for diagram export | Inventoried |
| `prompts/import-excalidraw.md` | 1359 | Pi prompt template for Excalidraw import | Inventoried |
| `prompts/import-mermaid.md` | 1570 | Pi prompt template for Mermaid import | Read (full) |
| `prompts/import-plantuml.md` | 1443 | Pi prompt template for PlantUML import | Read (full) |
| `prompts/profile.md` | 1829 | Pi prompt template for client profiles | Read (full) |

### 3.2 `.github/` Workflows, Config & Visual Proof (`50` files)

| Path | Bytes | Purpose | Review Status |
|---|---:|---|---|
| `.github/CODEOWNERS` | 17 | Assigns `* @cathrynlavery` | Read (full) |
| `.github/FUNDING.yml` | 22 | GitHub funding config | Inventoried |
| `.github/PULL_REQUEST_TEMPLATE.md` | 1664 | PR checklist | Inventoried |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | 2115 | Structured bug report form | Inventoried |
| `.github/ISSUE_TEMPLATE/config.yml` | 248 | Issue chooser config | Inventoried |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | 1757 | Structured feature request form | Inventoried |
| `.github/ci/node/{.gitignore,package-lock.json,package.json}` | 14 / 5304 / 124 | Locked Node CI deps (`claude` plugin validator CLI) | Inventoried |
| `.github/ci/python/{pyproject.toml,uv.lock}` | 174 / 12065 | Locked Python CI deps (Playwright, Pillow, etc.) | Inventoried |
| `.github/dependabot.yml` | 965 | Dependency update automation | Inventoried |
| `.github/zizmor.yml` | 89 | Disables `anonymous-definition` & `concurrency-limits` audits | Read (full) |
| `.github/workflows/ci.yml` | 43289 | Full cross-OS CI matrix (`ubuntu`, `windows`, `macos`) + Python 3.9 compat | Read (excerpt) |
| `.github/workflows/auto-bump.yml` | 14504 | Post-merge manifest version bump on `main` (ADR 0009) | Read (excerpt) |
| `.github/workflows/pages.yml` | 1284 | Publishes `skills/diagram-design/assets/` to GitHub Pages | Read (full) |
| `.github/workflows/ci-configuration.yml` | 665 | Runs `zizmor-action` on `.github/**` workflow edits | Read (full) |

<details>
<summary>33 Binary PR Preview & Visual Proof Images under <code>.github/pr-*</code> (all Inventoried by exact path & size)</summary>

- `.github/pr-previews/editorial-diagrams-2.5.10.jpg` (321,385b)
- `.github/pr-visual-proof/140/{dark,full,light}.png` (162,606b / 320,162b / 147,771b)
- `.github/pr-visual-proof/167/{flowchart-dark,flowchart-full,flowchart-light,nested-dark,nested-full,nested-light}.png` (137,980b / 256,618b / 136,406b / 87,013b / 211,462b / 84,347b)
- `.github/pr-visual-proof/169/{dark,full,light}.png` (53,334b / 260,223b / 53,098b)
- `.github/pr-visual-proof/228/{dark,full,light}.png` (65,557b / 125,767b / 65,449b)
- `.github/pr-visual-proof/231/{dark,full,light}.png` (131,991b / 285,662b / 131,509b)
- `.github/pr-visual-proof/279/{animations,architecture,datalake,db-schema,high-level-vertical,high-level,swimlane}.png` (283,939b / 214,123b / 217,103b / 439,381b / 451,792b / 411,012b / 220,051b)
- `.github/pr-visual-proof/369/{dark,full,light}.png` (143,721b / 188,803b / 148,559b)
- `.github/pr-visual-proof/readme-header/{demo-contact,hero-dark-graphite,readme-top-dark,readme-top-light}.png` (347,977b / 374,056b / 449,216b / 150,049b)

</details>

### 3.3 Documentation & Architecture Decision Records (`docs/`, `163` files)

| Group | Count | Notes & Review Status |
|---|---:|---|
| `docs/cookbook.md` | 1 | Operator runbook (`R0`–`R9` recipes); **Read (excerpt)** |
| `docs/superpowers/` | 2 | Design plan & spec for polar chart (`2026-08-18-polar-chart*.md`); **Inventoried** |
| `docs/adr/` | 21 | ADRs `0001`–`0019` settling motion controller, taxonomy bar, byte cap, label checks, post-merge bumps, block registry, waterfall, delta, axonometrics, service blueprint, SBGN, steps, no hidden disclosure; **`0004`, `0007`, `0010`, `0015-*`, `0016-merges-*`, `0019` Read (excerpt); remainder Inventoried** |
| `docs/hero/` & `docs/pr-previews/` | 30 | `5` hero media assets (`demo.gif`, `demo-light.gif`, `hero-dark.webp`, `hero-light.webp`, `social-preview.png`) + `docs/pr-previews/waterfall/plausible-wrong.md` + `24` PR preview PNG/JPGs (`25` files under `docs/pr-previews/`); **Inventoried** |
| `docs/screenshots/` | 109 | `54` canonical Chromium PNGs + `manifest.json` + `53` WebP README thumbnails + `thumbs/manifest.json`; **Inventoried** |

<details>
<summary>Exact Paths: All 21 ADRs + Superpowers + Hero/PR-Preview + Screenshot Files</summary>

- **ADRs (`docs/adr/`):**
  - `0001-static-by-default-single-pinned-controller.md`
  - `0002-semantic-patterns-do-not-expand-the-taxonomy.md`
  - `0003-reveal-is-the-only-sanctioned-autoplay.md`
  - `0004-skill-md-byte-cap-and-trigger-rich-description.md`
  - `0005-label-geometry-is-verified.md`
  - `0006-client-profiles-and-marker-first-resolution.md`
  - `0007-new-layout-grammars.md`
  - `0008-native-host-manifests-share-one-plugin-root.md`
  - `0009-versions-are-bumped-on-main-after-merge.md`
  - `0010-block-registry-metadata-contract.md`
  - `0011-waterfall-is-a-running-total-grammar.md`
  - `0012-architecture-delta.md`
  - `0013-exploded-axonometric.md`
  - `0014-axonometric-plan.md`
  - `0015-service-blueprint-is-a-visibility-line-grammar.md`
  - `0015-state-note-termination.md`
  - `0016-merges-need-a-same-head-greptile-score.md`
  - `0016-sbgn-is-a-bipartite-process-grammar.md`
  - `0017-openai-directory-snapshots.md`
  - `0018-steps-is-an-ordered-stage-rail-grammar.md`
  - `0019-no-hidden-disclosure.md`
- **Superpowers (`docs/superpowers/`):**
  - `plans/2026-08-18-polar-chart.md`, `specs/2026-08-18-polar-chart-design.md`
- **Hero & PR Previews (`docs/hero/`, `docs/pr-previews/`):**
  - `docs/hero/{demo-light.gif,demo.gif,hero-dark.webp,hero-light.webp,social-preview.png}`
  - `docs/pr-previews/2.6.11/variants-{desktop,mobile}.jpg`
  - `docs/pr-previews/{arc-diagram,architecture-containment,box-plot,sbgn,schedule-network,service-blueprint}/<type>-{dark,full,light}.png`
  - `docs/pr-previews/waterfall/{plausible-wrong.md,plausible-wrong.png,waterfall-dark.png,waterfall-full.png,waterfall-light.png}`
- **Canonical Screenshots & Thumbs (`docs/screenshots/`):**
  - `manifest.json`, `thumbs/manifest.json`
  - PNGs + WebPs for the 52 canonical types plus `import-drawio.{png,webp}` and `quadrant-consultant.png` (`architecture-delta`, `architecture`, `axonometric-plan`, `bar`, `data-flow`, `db-schema`, `dependency`, `deployment`, `dp-integration`, `dp-security-matrix`, `er`, `event-modeling`, `exploded`, `fishbone`, `flowchart`, `gantt`, `git-graph`, `heatmap`, `high-level`, `import-drawio`, `it-state`, `journey`, `kanban`, `layers`, `line`, `loop`, `medallion`, `nested`, `org-chart`, `polar`, `process`, `pyramid`, `quadrant`, `quadrant-consultant` [PNG only], `radar`, `requirement-traceability`, `sankey`, `sbgn`, `scatter`, `schedule-network`, `sequence`, `service-blueprint`, `state`, `steps`, `story-map`, `swimlane`, `timeline`, `tree`, `treemap`, `uml-class`, `unit-grid`, `venn`, `wardley`, `waterfall`).

</details>

### 3.4 Distributable Skill (`skills/diagram-design/`, `326` files)

- **Core Entrypoint:** `skills/diagram-design/SKILL.md` (**Read in full**) — orchestrates type selection, semantic patterns, style-guide gate, colors/typography, orthogonal connector rules, 4px grid & 9-node/12-arrow/2-coral budgets, varied summary cards, taste gate, templates, importers, accessible SVG contract, and manual export.
- **Skill Scripts (`9` files, headers/contracts Read):**
  - `drawio_extract.py` (supports raw XML, compressed `<diagram>`, PNG `mxfile`, SVG `content`)
  - `mermaid_extract.py` (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `erDiagram`, `quadrantChart`)
  - `excalidraw_extract.py` (`.excalidraw` / `.excalidraw.json` scenes, frames, bound labels)
  - `plantuml_extract.py` (`sequence` and `class` grammars; fails closed on `!include`/URLs)
  - `export_svg.py` (scopes `<style>` into `<svg>`, prefixes `<defs>` IDs by slug, converts HTML motion attributes to valid XML)
  - `export_png.py` / `export_pdf.py` (Playwright Chromium with `?motion=static`, `15s` `networkidle` + `window.stop()` fallback settle)
  - `self_check.py` (zero-dependency HTML/a11y/security/CSS/viewBox/glyph-advance checker shipped to end users)
  - `verify_geometry.py` (label-mask paint-order clipping & orthogonal connector port/border checks)
- **Skill References (`71` files):** `19` core cross-cutting specs (most **Read in full/excerpt**) + `52` `type-*.md` diagram grammars (**Inventoried**).
- **Skill Assets (`245` files):** `index.html` (gallery, **Read excerpt**), `icons.html` (generated icon sheet, **Inventoried**), `5` HTML templates (`template.html`, `template-dark.html`, `template-full.html`, `template-motion.html`, `template-terminal.html`; `template.html` & `template-terminal.html` **Read excerpt**), plus `238` `example-*.html` diagrams (**Inventoried**).

<details>
<summary>Exact Paths: All 71 Reference Files & 245 Asset Files in <code>skills/diagram-design/</code></summary>

- **19 Core References (`skills/diagram-design/references/`):** `animation.md`, `doctor.md`, `export-registry.md`, `export.md`, `import-drawio.md`, `import-excalidraw.md`, `import-mermaid.md`, `import-plantuml.md`, `layout-budget.md`, `onboarding.md`, `output-spec.md`, `primitive-annotation.md`, `primitive-icons.md`, `primitive-sketchy.md`, `primitive-terminal.md`, `primitives-core.md`, `profiles.md`, `semantic-patterns.md`, `style-guide.md`.
- **52 Visual Type Specs (`skills/diagram-design/references/type-*.md`):** `architecture-delta`, `architecture`, `axonometric-plan`, `bar`, `data-flow`, `db-schema`, `dependency`, `deployment`, `dp-integration`, `dp-security-matrix`, `er`, `event-modeling`, `exploded`, `fishbone`, `flowchart`, `gantt`, `git-graph`, `heatmap`, `high-level`, `it-state`, `journey`, `kanban`, `layers`, `line`, `loop`, `medallion`, `nested`, `org-chart`, `polar`, `process`, `pyramid`, `quadrant`, `radar`, `requirement-traceability`, `sankey`, `sbgn`, `scatter`, `schedule-network`, `sequence`, `service-blueprint`, `state`, `steps`, `story-map`, `swimlane`, `timeline`, `tree`, `treemap`, `uml-class`, `unit-grid`, `venn`, `wardley`, `waterfall`.
- **Assets (`skills/diagram-design/assets/`):** `icons.html`, `index.html`, `template.html`, `template-dark.html`, `template-full.html`, `template-motion.html`, `template-terminal.html`, plus `238` `example-*.html` files covering `-light`, `-dark`, and `-full` variants of the 52 types as well as multi-scenario/named variants (`axonometric-plan-{campus,coffee-shop,warehouse}`, `exploded-{ai-stack,keyboard,phone,unboxing}`, `high-level-vertical`, `datalake`, `import-{drawio,excalidraw,mermaid,plantuml}`, `loop-terminal`, `paved-road-animated`, `policy-trace-animated`, `queue-animated`, `quadrant-consultant`, `sequence-oauth`, `state-lifecycle`, `tree-block-decomposition`, and `-animated` variants for `axonometric-plan-*` and `exploded-*`).

</details>

### 3.5 Repository Verification, Build & Fixture Scripts (`scripts/`, `216` files)

- **Builders (`6` `build-*.py`):** `build-axonometric-plan-examples.py`, `build-exploded-examples.py`, `build-icons.py`, `build-claude-skill-zip.py`, `build-openai-plugin-zip.py`, `build-readme-thumbs.py`.
- **Helpers, Release & Core Linters (`11`):** `axonometry.py`, `bump-plugin-version.py`, `plugin_version_history.py`, `render-canonical-screenshots.py`, `screenshot_catalog.py`, `fix-mojibake.py`, `css_property_scan.py`, `html_comments.py`, `lint-render.py` (Playwright paint-diff clipping detector), `lint-skin.py`, `lint-skin-baseline.txt`.
- **Verifiers (`43` `verify*.py`):** `10` cross-cutting gates (`verify-contrast.py`, `verify-docs-sync.py`, `verify-doctor.py`, `verify-geometry.py`, `verify-motion.py`, `verify-plugin-package.py`, `verify-screenshot-freshness.py`, `verify-semantic-motion.py`, `verify-skin-polarity.py`, `verify_static_svg_visibility.py`) + `4` import verifiers (`verify-{drawio,excalidraw,mermaid,plantuml}-import.py`) + `29` type/grammar verifiers (`verify-{arc-diagram,architecture-containment,architecture-delta,axonometric-plan,beeswarm,block-registry,box-plot,bubble,bump,dumbbell,event-modeling,exploded,git-graph,heatmap,marimekko,polar,requirement-traceability,ridgeline,sankey,sbgn,schedule-network,sequence-oauth,service-blueprint,slopegraph,steps,streamgraph,treemap,unit-grid,waterfall}.py`).
- **Unit & Adversarial Test Suites (`56` `test-*.py`):** Paired adversarial suites covering the builders (`5`), CSS/HTML/install/mojibake/a11y/skin scanners (`5`), exporters (`3`), docs/policy/packaging/doctor/motion/contrast/geometry (`10`), importer verifiers (`3`), and `30` type/semantics verifiers.
- **Fixtures (`13`):** `scripts/fixtures/sample-{adversarial.excalidraw,adversarial.mmd,adversarial.puml,architecture.drawio,class.puml,flowchart.mmd,multi.puml,quadrant.mmd,readme-with-mermaid.md,sequence.puml,whiteboard.excalidraw}`, `service-blueprint-japanese-two-line.html`, `waterfall-plausible-wrong.html`.
- **Vendored SVG Icons (`87`):** `scripts/vendor/icons/{devicon (2), logz (3), simple (21), tabler (56), url (5)}` (source inputs to `build-icons.py`).

---

## 4. Confirmed Inconsistencies, Gaps & Unchecked Rules

Separating directly observed issues from verified facts:

| Issue | Observed Evidence | Impact |
|---|---|---|
| **Missing `prompts/import-drawio.md`** | `commands/` contains 7 commands (`doctor`, `export-diagram`, `import-drawio`, `import-excalidraw`, `import-mermaid`, `import-plantuml`, `profile`), whereas `prompts/` only contains 6 files—omitting `import-drawio.md`. Confirmed intentional/synced gap in `scripts/verify-docs-sync.py` (`ROUTING_SURFACES` lists 7 `commands/*` vs 6 `prompts/*`, and `SIZE_PRESET_SURFACES` validates `commands/import-*.md` only). | Pi users lack a `/import-drawio` prompt template despite draw.io extraction shipping in `skills/diagram-design/scripts/drawio_extract.py`. |
| **Duplicate ADR numbers** | `docs/adr/` contains two `0015-*` files (`0015-service-blueprint-is-a-visibility-line-grammar.md`, `0015-state-note-termination.md`) and two `0016-*` files (`0016-merges-need-a-same-head-greptile-score.md`, `0016-sbgn-is-a-bipartite-process-grammar.md`). | Ambiguous ADR references (`ADR 0015` / `ADR 0016` can resolve to two distinct decisions). |
| **Stale `CHANGELOG.md` manifest list** | `CHANGELOG.md` top versioning note states post-merge auto-bump updates *"the Claude, Codex, and Factory manifest versions"*, omitting `.qoder-plugin/plugin.json`. Meanwhile `.maintainer-policy.json` (`versioning.manifests`) and `scripts/bump-plugin-version.py` (`MANIFEST_PATHS`) update all 4 manifests. | Minor documentation drift after Qoder plugin support was added. |
| **CI-unguarded doc surfaces** | `AGENTS.md` explicitly warns that four PR updates are **not** checked by CI: README thumbnails, README named-variant bullets, README architecture file tree sorting, and `layout-budget.md` new-type rows (plus external repo/site counts). | New diagram types can still miss README or budget table entries unless contributors manually check `AGENTS.md`. |
| **Legacy skin exemptions** | `scripts/lint-skin-baseline.txt` exempts `20` pre-2.0 `example-*.html` files from strict palette/skin conformance under `--all --baseline` (they still undergo a11y checks). | Older examples diverge slightly from the v2.x semantic token palette. |

---

## 5. Audit Coverage Statement

* **Total tracked files accounted for:** **`791 / 791`** (`100%` of files in `cathrynlavery/diagram-design` `main`, inventoried with exact paths and byte sizes).
* **Files read directly (full or substantial excerpts):** ~`75` files — root governance/policy/docs (`AGENTS.md`, `CONTRIBUTING.md`, `.maintainer-policy.json`, `SKILL.md`, `CLAUDE.md`, `PRIVACY.md`, `SECURITY.md`, `THIRD_PARTY_LICENSES.md`, `CHANGELOG.md`, `README.md`, `cookbook.md`), all `7` plugin/marketplace manifests, all `4` CI workflows + `.zizmor.yml`/`CODEOWNERS`, all `7` `commands/*.md` + sampled `prompts/*.md`, `14` core `references/*.md`, `9` skill scripts (`self_check.py`, `verify_geometry.py`, 4 extractors, 3 exporters), `8` root CI/lint/build scripts, `6` ADRs, `2` HTML templates + `index.html`, and `lint-skin-baseline.txt`.
* **Files grouped without reading individual bodies:** `52` `type-*.md` references, `238` `example-*.html` assets, `56` `test-*.py` suites, `43` `verify*.py` scripts, `13` fixtures, and `252` binary images/icons (`docs/screenshots`, `docs/hero`, `docs/pr-previews`, `.github/pr-visual-proof`, `scripts/vendor/icons`, root `assets/`).

---

## 6. High-Value Ideas to Adopt into VisuCode (`d:\visu-code`)

VisuCode already has major capabilities `diagram-design` lacks: **persistent project memory** (YAML maps, AST/symbol scanner, coverage & drift checks, human node locks, atomic ops, git diff ghosts, interactive React 19 viewer). Combining VisuCode's **stateful code grounding** with `diagram-design`'s **visual restraint, grammars, safety, and export verification** yields clear upgrades:

| Priority | Idea from `diagram-design` | Where It Fits in VisuCode | Why It Helps |
|---|---|---|---|
| **P0** | **Accessible & multi-embed safe SVG export** | [render.ts](file:///d:/visu-code/src/core/render.ts), [static-export.ts](file:///d:/visu-code/src/core/static-export.ts) | Emit `role="img"`, `aria-labelledby="<slug>-title <slug>-desc"`, `<title>` as first `<svg>` child, and slug-prefixed `<defs>` IDs (`#vmap-<slug>-arrow`) so multiple exported VisuCode SVGs on the same Notion/HTML doc page never collide on arrow markers. |
| **P0** | **Geometry & paint-order gates in `layoutQuality()`** | [layout-quality.ts](file:///d:/visu-code/src/core/layout-quality.ts), [layout.ts](file:///d:/visu-code/src/core/layout.ts) | Enforce paint order `background -> zones -> edges -> labels -> nodes`, verify edge label masks never overlap nodes, forbid edge segments running on node borders or within `8px` of rounded corners, enforce `>= 12px` port spacing, and swap rough text width estimates for `0.60em` sans / `0.62em` mono / `1.0em` CJK glyph advances. |
| **P0** | **Finish PNG / Vector PDF export with stalled-font protection** | [static-export.ts](file:///d:/visu-code/src/core/static-export.ts) / CLI export | Replace VisuCode's unimplemented PNG stub with Playwright Chromium capture using `?static=1`, exact `viewBox` sizing, and `networkidle` timeout + `window.stop()` fallback so corporate proxies/offline machines never hang exports. |
| **P1** | **WCAG Contrast & Skin Polarity Gate** | [theme.ts](file:///d:/visu-code/src/core/theme.ts), [validate.ts](file:///d:/visu-code/src/core/validate.ts) | Verify light/dark theme tokens clear `4.5:1` (text) and `3.0:1` (edges/borders) after alpha compositing over background, and word legend ramps by contrast rather than lightness so dark-mode switches never invert meaning. |
| **P1** | **Architectural Grammars: `delta`, `containment`, `steps`, `layers`** | [types.ts](file:///d:/visu-code/src/core/types.ts), [schema.ts](file:///d:/visu-code/src/core/schema.ts) | Go beyond `graph`/`sequence`/`erd`/`mermaid` by adding first-class **Architecture Delta** (Before/After + center change ledger for PRs), **Containment** (dashed admin bounds vs solid traffic scopes), **Steps** (CI/request rail), and **Layer Stack** (middleware/security controls). Also support native rendering for `mermaid` instead of raw text fallback. |
| **P1** | **Zero-Trust Importers → `.vmap.yaml`** | New `vibemap import` command | Port `drawio_extract`, `excalidraw_extract`, `plantuml_extract`, and multi-grammar `mermaid_extract` to convert messy team diagrams into clean, code-linked `.vmap.yaml` files—strictly rejecting source coordinates/styles and untrusted DTDs/URLs. |
| **P2** | **Output Dials (`Size × Detail × Audience`) & 1–2 Accent Restraint** | `vibemap export` & [MapCanvas.tsx](file:///d:/visu-code/viewer/src/MapCanvas.tsx) | Add preset frames (`doc-inline 960×600`, `doc-wide 1280×720`, `slide-16x9`, `fit`), detail compression (`faithful`, `balanced <= 12`, `simplified <= 7`), and reserve the primary accent color strictly for 1–2 focal/changed/drifted nodes instead of coloring every node kind loudly. |
| **P2** | **Repo Skin Onboarding (`vibemap theme init`)** | [theme.ts](file:///d:/visu-code/src/core/theme.ts) | Scan the host repository's CSS custom properties or `tailwind.config.*` to theme exported static HTML/SVGs to match the repo's documentation site, saved cleanly as a theme profile. |
