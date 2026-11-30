# Research: what to take from `cathrynlavery/diagram-design`

Read-only study of https://github.com/cathrynlavery/diagram-design, compared against this repo
(VisuCode / `vibemap`), ending in a ranked list of things we can copy and things we should not.

Date: 2026-11-29. Cloned to a temp folder, nothing in that repo was modified.

---

## 0. How this was read, and what is not claimed

I cloned the repo (791 tracked files) and read these files in full:

| File | Lines | What it gave |
|---|---|---|
| `AGENTS.md` | 24 | the checklist for adding a diagram type |
| `CONTRIBUTING.md` | 426 | the 110 gate commands and the rules behind them |
| `.maintainer-policy.json` | 195 | gates and release policy as machine-readable data |
| `skills/diagram-design/SKILL.md` | 387 | the router: philosophy, type table, budgets, checklists |
| `references/layout-budget.md` | 105 | 4px grid, per-type limits, page layout |
| `references/semantic-patterns.md` | 154 | 9 behaviour patterns above the layout types |
| `references/output-spec.md` | 278 | format, size, detail, audience dials, type ramp |
| `references/type-heatmap.md` | first 60 of ~105 | the shape of a type reference |
| `commands/doctor.md`, `commands/export-diagram.md` | 40 + 35 | how a command delegates to a reference |
| `.github/workflows/ci.yml` | first 50 | gate wiring |

Everything else is inventoried only: the other 51 type references, 238 example HTML files, 42
`verify-*.py`, 56 `test-*.py`, 20 ADRs, 111 PNGs, 55 WebPs, 88 SVGs. I did not read those bodies.
Where I state a number below it comes from `ls`, `wc -l` or the file itself, not from memory.

Numbers that matter:

- 52 type references, about 10,700 lines of reference prose in total.
- 238 `example-*.html` files: roughly 3 variants per type, plus named variants.
- 42 `scripts/verify-*.py` and 56 `scripts/test-*.py`, nearly one pair per type.
- 110 commands in `gates.local_commands`.
- 4 native manifests (`.claude-plugin`, `.codex-plugin`, `.factory-plugin`, `.qoder-plugin`).
- `SKILL.md` is capped at 40,000 bytes, enforced by a gate, so it stays loadable.

---

## 1. What the project actually is

It is not an app. It is an **agent skill plus a specification library plus a check suite**.

The product is text. `SKILL.md` is a router. Each of the 52 diagram types has a reference file that
states when to use it, the layout geometry, the required SVG primitives, the anti-patterns, and which
verifier proves the drawing is honest. The example HTML files are the fixtures. The Python scripts
are the judges.

The important structural decision: **the specification is executable**. A rule that says "arrow
labels must sit on an opaque mask with a 6 to 10px gap" has `verify_geometry.py` behind it, and that
verifier has `test-verify-geometry.py` with adversarial cases behind *it*. Prose that cannot be
checked is either deleted or clearly marked as taste.

Our repo is the same kind of product (a format, a rulebook, a generator) but we ship the rulebook as
generated agent instructions and the quality bar as `validate.ts` codes. Theirs is a catalogue of
layouts. Ours is a memory of one codebase. Different jobs, and that is why the overlap is useful:
they have solved the "many diagram kinds, all consistent" problem, and we have solved the "is this
drawing still true about the code" problem, which they explicitly say they cannot do
(`CONTRIBUTING.md`, "Keep diagram claims checked": their verifiers prove internal consistency only).

---

## 2. Five ideas that make it work

1. **Router plus one file per type.** The router holds selection and universal rules. Detail lives in
   one file per type, loaded only when that type is chosen. The router has a byte cap so it cannot
   grow back into a monolith.
2. **Budgets are numbers, per type.** Not "keep it simple" but "max 5 lifelines", "max 8 bars",
   "max 4 tree depth", "exactly 1 focal stage".
3. **Every type has a verifier, and every verifier has an adversarial test.** The test file contains
   a *plausible wrong* drawing, e.g. a waterfall whose end label reads 236 while its deltas sum to 238.
4. **Two layers above the layout.** A semantic pattern ("fan-in queue", "lifecycle phase map") picks
   the behaviour primitives; the visual type picks the geometry. Nine patterns, 52 types, and a rule
   that a pattern may tighten a budget but never add a second layout grammar.
5. **Policy is data, and a test checks the data against reality.** `.maintainer-policy.json` lists the
   gates; `test-maintainer-policy.py` fails if a verifier exists that the policy does not run.

---

## 3. What we can pick up, ranked by value per unit of work

Effort is rough: **S** is under a day, **M** is a few days, **L** is a week or more.

| # | Idea | Why it matters for VisuCode | Effort |
|---|---|---|---|
| 1 | Docs-sync gate | Our format doc is already wrong in three places (see §11). A gate stops that permanently | S |
| 2 | Per-type budgets | We cap nodes per level only; every type has the same shape of limit | S |
| 3 | A verifier per map type, with an adversarial fixture | We validate fields, we do not validate the drawing against its own claims | M |
| 4 | Chart map types (§4) | The explicit ask: more diagram variety, mostly cheap because we already collect the data | L, staged |
| 5 | Per-type reference files under the agent guide | Our guide is one generated file; it cannot grow to 20 types | M |
| 6 | Semantic `pattern` field | Turns "which type" into "what does the reader need to understand" | M |
| 7 | The six connector rules, enforced in `layout-quality.ts` | We route with A*, but nothing states or checks the invariants | M |
| 8 | Export presets and PDF | Our exports are one fixed shape; theirs are five destinations | M |
| 9 | Import extractors with a shared digest | We import Mermaid only; draw.io and Excalidraw users are the bigger market | M each |
| 10 | Design tokens as roles, plus saved profiles | Our theme is per-kind colours; no brand story, no accent discipline | M |
| 11 | The anti-pattern list and the pre-output checklist | We have `docs/UI-SLOP-AUDIT.md`; theirs is written against diagrams | S |
| 12 | Machine-readable policy file | Cheap, and it prevents gate rot as CI grows | S |

### 3.1 Docs-sync gate (do this first)

Their `verify-docs-sync.py` checks that the counts and paths claimed in prose still match the repo:
the type count, the README file tree, every reference link, every style-guide anchor, the gallery
entries, the command and prompt surfaces, font-link parity, and the router's split points.

Our equivalent is a single test that reads `src/core/types.ts` and `src/core/defaults.ts` and asserts
that `docs/FORMAT.md` matches: the node kind list, the status list, the group kind list, the level
caps, the edge kind list, the five patch op families. It needs no new dependency, and it fails today.
That failure is the point. Do not fix the doc first and add the gate after; add the gate, watch it
fail, then fix the doc so the gate goes green.

### 3.2 Per-type budgets

Our limits are per level only (`9/12`, `10/16`, `16/20`). Sequence and ERD have their own natural
ceilings that we do not state anywhere: lifelines, `alt` regions, fragment nesting, entities, fields
per entity, table depth. Their table (`layout-budget.md`) is directly copyable row for row for the
types we already have:

| Our type | Limit we should state |
|---|---|
| sequence | 5 participants, 2 `alt` regions, 1 nesting level, 1 combined fragment |
| erd | 8 entities, 8 fields shown per entity, 6 foreign keys |
| graph, level overview | 9 soft, 12 hard (already in config) |
| graph, groups | 4 groups, 3 nesting levels |
| mermaid passthrough | warn above the graph caps |

Add them to `config.yaml` limits and to the agent guide table, and emit a warning code when crossed.
Warnings, not errors, except where a render would break.

### 3.3 Verifier per type with an adversarial fixture

The pattern is `scripts/verify-<type>.py` plus `scripts/test-verify-<type>.py`, where the test ships a
drawing that is wrong in a believable way. For us the artifact is a `.vmap.yaml` plus the layout the
engine produces, so the check runs in Vitest:

- `test/layout/verify-sequence.test.ts`: a sequence map whose fragment spans steps that do not exist,
  and one whose participants repeat, must fail; the shipped example maps must pass.
- `test/layout/verify-erd.test.ts`: a relation pointing at a missing entity, a duplicate primary key
  in one table, a cardinality that disagrees with an FK, must fail.

The second half of their rule is the useful one: **the fixture must be a plausible mistake**, not a
syntax error that any parser catches. Write the mistake a model would actually make.

### 3.4 Chart map types

See §4. This is the largest item and the one the user asked about directly. It is staged: model
first, one type end to end, then the rest.

### 3.5 Reference files under the agent guide

Today `.vibemap/AGENT_GUIDE.md` is generated from a 163 line template plus `rules.ts`. That is still
one file. Their rule is: the router holds selection and universal rules, each type's detail is a
separate file loaded only when needed, and the router has a byte cap.

Our version: keep `AGENT_GUIDE.md` as the router (golden rules, the type table, budgets, the patch
protocol), and generate `.vibemap/refs/<type>.md` for the detail (data contract, layout facts, anti
patterns, verifier name, one worked example). Add a test that the router stays under, say, 24 KB and
that every type in `MAP_TYPES` has a reference file and a row in the router table. That last check is
exactly their `DESCRIPTION_ALIASES` problem: a type that exists but is not routed is invisible.

### 3.6 Semantic `pattern` field

Their strongest conceptual move. A reader does not need "a graph", they need "this is a bottleneck" or
"this is a lifecycle with retries and cancellation". The pattern then dictates the required elements:
a queue with visible slots and a count, a capacity label, admitted and deferred outcomes.

For us this is one optional key on a map, plus a small table:

```yaml
schema: 1
title: Ingest path
type: graph
pattern: bottleneck        # optional, from a closed list
```

Patterns worth having first, because they fit codebase maps: `bottleneck`, `lifecycle`, `control
catalog` (where a rule is enforced: editor, CI, review, runtime), `paved road` (what agents may and may
not do), `traceable decomposition` (IDs you can cite in a review). Each pattern adds required fields, a
tighter budget, and its own warning code. Keep the list closed and small; their ADR 0002 exists
because this layer kept trying to become a second taxonomy.

### 3.7 The six connector rules

This is the most directly reusable quality artifact in the repo. Their rule set, from `SKILL.md` §6:

1. Orthogonal only. Off-axis connections are rounded elbows at radius 8, never diagonals.
2. Every arrow label sits on an opaque mask, beside the segment, with a 6 to 10px gap, never on the line.
3. No shared or stacked strokes. Parallel routes offset by 12px or more; one bridge at a single crossing.
4. Fan attach points. Connections on one edge get separate points at `L * k / (N + 1)`, 12px apart.
5. No transit behind a non-endpoint box. Reroute. If unavoidable, dash it and drop the marker.
6. Mask before node. A label mask must not overlap a node painted after it.

We already have `layout.ts` (2,203 lines, A* router) and `layout-quality.ts`. Rules 1, 3, 4, 5 and 6
are all checkable on a `GraphLayout` without touching the renderer: compare each edge's points for
axis alignment, measure each label rect against the paper colour beneath it, count attach points per
side, test each segment against non-endpoint boxes. Add them as quality warnings, then as errors once
the shipped fixture maps pass.

### 3.8 Export presets and PDF

Their model: the HTML is the source of truth, and every other format is produced *from* it, never
hand-authored. Presets set the `viewBox` and the type ramp together, so a slide does not inherit
document type sizes.

Our `static-export.ts` already writes an HTML index plus one rendered image per map. It is a folder, not one file, so the pieces to add are:

- named presets: `doc-inline` 960x600, `doc-wide`/`slide-16x9` 1280x720, `social-og` 1200x632,
  `print-a4` 1120x792, `fit`;
- a scale flag for raster output (they default to 2, allow 1 to 4 including fractions);
- a PDF path. We already have Playwright as a dev dependency for the layout screenshots, so this is
  `page.pdf()` on the same HTML, not a new pipeline;
- the `--full-page` idea: diagram only by default, editorial wrapper on request;
- the print rule: release `min-width` and `overflow-x` under `@media print`, after the `svg` rule,
  because a media query adds no specificity.

### 3.9 Import extractors with a shared digest

Their rule is **extract, don't render**: no source coordinates, no source colours, no source fonts.
You keep content (components, relationships, grouping, direction) and discard the rest. Every
extractor prints the same digest shape: nodes, edges, containers, hubs, budget flags. Because the
shape is shared, the downstream redraw step does not care which source it came from.

We already accept `type: mermaid` with a raw `source`. The cheaper and better long-term move is a
small IR: run `drawio_extract`, `excalidraw_extract`, `plantuml_extract` into our existing
`VibeNode`/`VibeEdge`/`VibeGroup` shapes, then let the author (or agent) edit the result. Two rules to
copy verbatim: an import may never invent a component to fill a layout, and an import must report a
**fidelity ledger** of what was merged, collapsed or dropped, because the reader cannot see what is
missing.

### 3.10 Design tokens as roles, plus saved profiles

Their style guide names roles (`paper`, `ink`, `muted`, `soft`, `rule`, `accent`, `link`) and type
roles (`title`, `node-name`, `sublabel`, `arrow-label`, `eyebrow`). Type references write
`{node-name}`, and the skin resolves it. Two consequences we lack:

- **Accent discipline.** "Coral is editorial, not a flag. 1 to 2 focal elements per diagram. Using it
  on 5 nodes erases the signal." Our theme colours every node by kind, which is information, and we
  have no second channel for "the one thing that matters here". Add a `focal` flag on a node, cap it
  at 2 with a warning, and render it with an accent stroke.
- **Profiles.** A project marker file (`.vibemap/theme.yaml` already exists) plus a named profile per
  client or brand, resolved before the default. Onboarding from a website URL is their flow; ours can
  be "paste two hex values and a font, we save it as a profile". Low cost, and it is the difference
  between a demo and something a team ships.

### 3.11 Anti-patterns and the pre-output checklist

Their §4 table is written against AI slop for diagrams, and several rows apply to us unchanged:
identical boxes for every node, a legend floating inside the drawing area, shadow on any element,
a pill radius on a rectangle, 3 equal-width summary cards, and hidden-by-default disclosure. The last
one matters for us in a specific way: **the default frame must carry every fact**, because a PNG export
and a print see only that frame. Our viewer is interactive by design, so the rule becomes "anything
only visible after a click must also exist in the static export".

Their §9 gate is four questions plus a signal check plus a technical check. Ours can be a
`vibemap review` checklist in the guide: can I delete a node, merge two, drop an edge, drop a label.

### 3.12 Machine-readable policy

`.maintainer-policy.json` holds gates, merge rules, version policy, human gates. `test-maintainer-policy.py`
asserts the file matches the real manifests and the real CI steps. We have `npm run check` and a
Vitest suite; a small `policy.json` plus a test that every gate listed is a real script target would
take an hour and would catch the day someone adds a verifier and forgets the pipeline.

---

## 4. The catalogue: 52 types, and what each is worth to us

Verdict: **adopt** (fits a codebase memory tool), **later** (fits, but after the first set), **skip**
(domain specific or a poor fit for our purpose).

| # | Type | Shows | Verdict |
|---|---|---|---|
| 1 | Architecture | components and connections in one snapshot | adopt, as `graph` |
| 2 | Architecture delta | before/after topologies plus a changes ledger | later, we have `diff` already |
| 3 | IT current-state | legacy landscape by phase or department | skip |
| 4 | Flowchart | decision logic with branches | skip, overlaps `graph` |
| 5 | Sequence | time-ordered messages between actors | have it |
| 6 | State machine | states, transitions, guards | later |
| 7 | ER / data model | entities, fields, relationships | have it |
| 8 | Steps | short ordered method, numbered, with icons | adopt |
| 9 | Timeline | events positioned in time | adopt |
| 10 | Git graph | branches, merges, hotfixes, backports | later, `git.ts` already reads history |
| 11 | Swimlane | cross-functional process with handoffs | later |
| 12 | Quadrant | two-axis positioning, prioritisation | adopt |
| 13 | Radar | entities scored across 3 to 5 criteria | skip, hard to read at small size |
| 14 | Polar | one series across cyclic categories | skip |
| 15 | Loop | reinforcing cycle with a hub | later |
| 16 | Nested | hierarchy by containment | later |
| 17 | Tree | parent to children | later, `drill` is close |
| 18 | Org chart | ownership, reporting, escalation | skip |
| 19 | Layer stack | stacked abstraction levels | later |
| 20 | Exploded axonometric | one object pulled apart along an axis | skip |
| 21 | Axonometric plan | a floor or site from above at an angle | skip |
| 22 | Venn | overlap between sets | skip |
| 23 | Pyramid / funnel | ranked hierarchy or drop-off | later |
| 24 | Bar | quantitative comparison across categories | adopt |
| 25 | Waterfall | start total bridged to end total by signed contributions | adopt |
| 26 | Treemap | part of whole where sizes are the story | adopt |
| 27 | Heatmap | cross-tabulated matrix, fill encodes value | adopt |
| 28 | Line (+ slopegraph, ridgeline, streamgraph, bump) | trends, two-state change, distributions, rank movement | adopt, line and slopegraph first |
| 29 | Gantt | tasks and phases on a timeline | later |
| 30 | Scatter (+ bubble, beeswarm, box plot) | correlation, third variable, distribution per group | later (box plot only) |
| 31 | High-level | end-to-end data stack on a cluster | skip |
| 32 | Process | multi-actor sequential process | skip, we have `sequence` |
| 33 | Medallion | multi-tier storage with quality levels | skip |
| 34 | Data flow | role-scoped flow at each step | skip |
| 35 | DP integration | sources to core to consumers | skip |
| 36 | DP security matrix | permissions per role per component | later, as a pattern |
| 37 | Sankey | a quantity splitting across stages | later |
| 38 | Fishbone | causes of one effect, grouped | later |
| 39 | Wardley | value chain against evolution | skip |
| 40 | Kanban | WIP by state, with limits | later |
| 41 | User journey | what a person does, and how it feels | skip |
| 42 | Service blueprint | customer actions against hidden service layers | skip |
| 43 | Deployment | zones, hosts, artifacts, replicas, ports | later, `external` nodes cover most |
| 44 | Dependency graph (+ arc diagram) | fan-in, cycles, skip spans | adopt as `imports` view |
| 45 | UML class | classes, operations, inheritance | later |
| 46 | Story map | narrative sliced into releases | skip |
| 47 | Database schema | SQL types, constraints, indexes | later, extends our `erd` |
| 48 | SBGN | biological process graph | skip |
| 49 | Requirement traceability | requirements, design, tests, linked by IDs | later, strong idea, see below |
| 50 | Event modeling | commands, events, read models per stage | skip |
| 51 | Unit grid | one whole counted in 100 equal cells | adopt, it is our coverage view |
| 52 | Schedule network | precedence, critical path, float | later |

### 4.1 The first set to build, in order

Eight types, each one data we already collect or can derive:

| Type | What it says about a codebase | Data we already have |
|---|---|---|
| Heatmap | where failures or churn cluster, module by release or sprint | `coverage.byDirectory`, journal history, git |
| Treemap | where the code actually is, by directory and file size | `FactsFile.size` and `lines` |
| Bar | build time, bundle size, or node count per package | `Facts.deps`, timing in CI |
| Line / slopegraph | how a metric moved across releases | history snapshots, `phases` |
| Waterfall | why the bundle or the node count grew between two versions | two `CheckStats` snapshots |
| Unit grid | coverage as 100 cells, which files are still dark | `CoverageReport` |
| Quadrant | debt against impact, to pick what to fix next | `drift`, `suggest` priorities |
| Steps | the release or onboarding path, numbered | `phases`, `AGENT_GUIDE` |

That is the whole argument for charts in this product: they are not decoration, they are the existing
reports drawn instead of printed. Four of the eight need no new collection at all.

### 4.2 What a chart needs from our schema

A chart map adds one `type` and one block. Sketch, additive, no existing key changes:

```yaml
schema: 2
title: Bundle size, 0.1.0 to 0.2.0
type: chart
level: detail
chart:
  kind: waterfall
  unit: kB
  scale: linear
  focal: client-bundle        # at most one
  bars:
    - { label: 0.1.0, value: 412, kind: total }
    - { label: auth, value: 38, kind: delta, sign: plus }
    - { label: editor, value: -12, kind: delta, sign: minus }
    - { label: 0.2.0, value: 438, kind: total }
  source: "vibemap export --stats"
```

Rules to copy from their type references, because they are what makes a chart honest:

- **The number is declared, not drawn.** The verifier recomputes from the declared values and compares
  with the rendered marks and labels. Their waterfall checks running totals; their treemap checks that
  cell area matches the declared value; their heatmap checks a monotone opacity ramp.
- **One focal mark.** Not the largest value, the one the title is about. Capped at 1 for charts.
- **Complete axes.** A heatmap that drops a bad row is a filtered view the reader cannot see. If a row
  is excluded, it is named in the footnote.
- **No invented data.** If a value is unknown, it is shown as unknown, never estimated to fill a cell.

Note the version question: `schema.ts` uses `.strict()`, so older readers reject `type: chart`. Either
bump `SCHEMA_VERSION` to 2 with a migration path, or teach the loader to report unknown types as a
clear error instead of a schema failure. Their version of this problem is a `VISUAL_TYPE_COUNT`
constant that four scripts and five documents must agree on; ours is smaller but the same shape.

---

## 5. The type reference template, filled for one of our types

Their files follow one shape. Copying the shape is worth more than copying any single file:

1. **Best for:** one sentence, plus three or four real uses.
2. **When not to use:** what a table or a paragraph would do better.
3. **Data contract:** exactly what the author writes, with a code block.
4. **Layout conventions:** plot area, cell or node sizes, gaps, minimum counts, maximum counts.
5. **Encoding rules:** what carries quantity, what carries category, what carries focus.
6. **Anti-patterns:** five or six named mistakes, each with why it fails.
7. **Honest-data rule:** what must be complete, what must be declared, what must be footnoted.
8. **Budget:** the row from the budget table.
9. **Verifier:** the script or test that proves the above.

Their heatmap reference is a good model of density: 116x56 cells with a 4px gap, a 6 by 5 maximum grid
inside a 1000x500 viewBox, a monotone ink ramp, one accent cell, and a stated rule that the focal
cell is excluded from the ramp scale because an outlier would flatten every other cell.

---

## 6. What not to copy

- **52 types at once.** Their own ADR 0002 exists to stop the semantic layer from becoming a second
  taxonomy. We should add three to four types per release, each finished to the verifier.
- **Three full variants of every example.** 238 HTML files is a maintenance bill, not a feature. Our
  viewer already gives us light and dark, and export presets give us the rest.
- **A Python toolchain.** Their checks are Python because the skill ships scripts an agent can run.
  Ours is TypeScript with Vitest; port the ideas, not the files.
- **Four plugin manifests.** Their distribution problem (Claude, Codex, Factory, Qoder, OpenAI
  directory, Claude Desktop ZIP limits) is not ours. We generate instructions per agent target, which
  is a different and simpler problem.
- **Their editorial type ramp and fonts.** Instrument Serif and Geist are a magazine look. Our
  hand-drawn skin is a deliberate, different product. Take the role model (`title`, `node-name`,
  `sublabel`), not the families.
- **Hidden disclosure anywhere.** Their ADR 0019 bans it outright. We need interaction, so the rule
  must be adapted, not dropped: every fact visible only after a click must also appear in the export.
- **Their example-driven style, applied to code.** A codebase map cannot be redrawn by taste; ours is
  generated and evidence-checked. Their process assumes a human is choosing every node.

---

## 7. What we already do better, so we do not copy their version of it

Worth stating plainly, because it changes the order of work.

- **Truth against the code.** `refs`, `evidence` (verified, declared, stale, planned), `drift`,
  `coverage`, `locks`: a drawing that has gone stale is detected. Their own CONTRIBUTING says their
  verifiers can only prove internal consistency, and suggests a sidecar of source data as future work.
  That is our core feature. Charts should reuse it: a chart map with a `source` that is a file or a
  command is a chart with evidence.
- **History and locks.** `journal`, `history`, `diff`, `change-delta`, `phases`, `locks` have no
  counterpart there. Any new type should participate: a chart in a change entry shows a delta.
- **Generated instructions per agent target.** `agent-kit/` generates the guide and recognises eight
  agent targets by their instruction files. They maintain one skill by hand. We should keep the
  generation and add the byte cap and the routing check.

---

## 8. Suggested order of work

Small, shippable steps. Each one leaves the repo green.

1. **Docs-sync test** (`S`). New `test/docs-sync.test.ts`. Read constants, assert `docs/FORMAT.md`.
   It will fail on the three drifts in §11. Fix the doc.
2. **Per-type budget rows** (`S`). Add sequence and ERD limits to `config.yaml` defaults and to the
   agent guide table. Emit warnings, not errors.
3. **Connector rules in `layout-quality.ts`** (`M`). Rules 1, 3, 4 first; 5 and 6 after the fixture
   maps are clean.
4. **Focal node** (`S`). `focal: true` on a node, cap 2, accent stroke, warning code when exceeded.
   This single change fixes the biggest visual weakness: everything is equally loud.
5. **Chart spike** (`M`). `type: chart` with one kind, `bar`, end to end: schema, layout, render,
   export, verifier, reference file, one example. Decide the version question here, with working code.
6. **Adopt the rest of the first eight** (`L`), one type per PR, each with a verifier and a
   plausible-wrong fixture. Waterfall and heatmap second and third, because they need a real numeric
   contract and will stress the design.
7. **Export presets and PDF** (`M`). Independent of charts, useful immediately.
8. **Router split** (`M`). Move per-type detail into `.vibemap/refs/`, cap the router, add the routing
   completeness test. Do this when the third chart type lands, not before.

---

## 9. Concrete things to write down, copied almost verbatim

These are short rules worth putting in our own guide, not code:

- The highest-quality move is usually deletion. Two nodes that always travel together are one node.
  Every edge carries information, or it goes.
- Accent is editorial, not a status. One or two focal elements. Five accents erase the signal.
- Above 9 nodes, it is probably two diagrams. Never ship a 40-node single canvas.
- When over budget, cut in this order: decoration, exact duplicates, leaf clusters, sinks that do not
  change the story, cross-cutting infrastructure, then split into overview plus detail. Never cut ad hoc.
- Render, then look. Save a PNG at scale 1 into a temp folder, and name at least one defect, or say why
  each known defect does not apply. Anything you would explain apologetically is a defect.
- Report a fidelity ledger whenever output is smaller than input: merged, collapsed, dropped, kept.
- A rule that cannot be checked is taste. Say so, or delete it.

---

## 10. Risks and open questions

Confirmed, not speculation:

- Adding `type: chart` breaks older readers because our schemas are `.strict()`. Needs an explicit
  decision (schema 2, or a graceful unknown-type error), before any chart work.
- Their 52 types are backed by 42 verifiers and 10,700 lines of reference prose. Adding types without
  reference files will produce exactly the drift our `FORMAT.md` already shows.
- Their gallery numbering and variant rules exist because a numbered, lettered gallery is a public
  interface. If our example gallery becomes public, the same bookkeeping is needed; today ours is not.

Open, for the maintainer to decide:

- Do charts belong to `vibemap` core, or to a separate generator that writes normal `.vmap.yaml` files?
  The second keeps schema 1 and keeps the viewer simple.
- Should a chart map be allowed to have `refs` and `evidence` like a graph node? I think yes: a chart
  with a stale source is a stale chart.
- Is a PDF export wanted, or is PNG at scale 2 enough for the reports we generate?

---

## 11. Evidence: our own documentation drift, found while comparing

`docs/FORMAT.md` disagrees with the code in four places. Exact lines:

| Line | Doc says | Code says |
|---|---|---|
| 22 | `overview 25 nodes / 3 edges per node, feature 30/5, detail 36/8` | `defaults.ts`: overview `9/12`, feature `10/16`, detail `16/20` |
| 45-46 | node kinds `service, api, database, cache, queue, external, ui, data, module, config, process, actor, note` | `types.ts` `NODE_KINDS`: 19 kinds, no `data`; includes `page`, `component`, `function`, `file`, `storage`, `decision`, `custom` |
| 47 | statuses `built, partial, planned, deprecated` | `types.ts` `NODE_STATUSES`: `planned, built, deprecated` (no `partial`) |
| 73 | group kinds `boundary`, `subsystem`, `trust` | `types.ts` `GROUP_KINDS`: `boundary`, `layer`, `team` |

This is the strongest argument in this document for item 3.1: the drift already happened, twice, and
nothing noticed.

Their equivalents, for reference: `verify-docs-sync.py`, `verify-screenshot-freshness.py` (PNG digest
against source HTML), `build-icons.py` plus `git diff --exit-code` on the generated files, and
`test-maintainer-policy.py` (policy must match reality).

---

## 12. Source paths used

Their repo, read in full: `AGENTS.md`, `CONTRIBUTING.md`, `.maintainer-policy.json`,
`skills/diagram-design/SKILL.md`, `references/layout-budget.md`, `references/semantic-patterns.md`,
`references/output-spec.md`, `references/type-heatmap.md` (partial), `commands/doctor.md`,
`commands/export-diagram.md`, `.github/workflows/ci.yml` (head).

Their repo, inventoried only: 791 tracked paths, including 52 `references/type-*.md`, 238
`assets/example-*.html`, 42 `scripts/verify-*.py`, 56 `scripts/test-*.py`, 20 `docs/adr/*.md`, 4
plugin manifests, `skills/diagram-design/scripts/` (9 packaged helpers), `assets/index.html` gallery.

Our repo, read: `src/core/types.ts`, `src/core/schema.ts` (head), `src/core/defaults.ts` (head),
`src/core/schema.ts` strict-mode usage, `src/agent-kit/guide.ts` (head), `docs/FORMAT.md`,
`package.json`.

---

## 13. Verdict: what is genuinely worth taking

Section 3 ranked everything. This section is the harder question: of that list, what would actually
make VisuCode better rather than bigger. Impact below is judgement, but each row names the measured
thing it rests on.

| Item | What actually changes | Verdict |
|---|---|---|
| Focal node (`focal: true`) | One map stops shouting: today colour encodes kind only, so every node is equally loud | Keep, first |
| Docs-sync test | `docs/FORMAT.md` is already wrong in four places (§11), measured, and nothing noticed | Keep, first |
| Sequence and ERD budget rows | We state caps only per level, so an agent can legally draw 20 lifelines | Keep |
| Chart types: heatmap, treemap, bar, unit grid | Four of the eight need no new data collection, they read `CoverageReport`, `FactsFile.size`, `Facts.deps` | Keep, after focal |
| Connector rules 4 then 3 then 1 | Fan attach points and 12px offsets are the visible defects in dense graphs | Keep, as warnings |
| Static-export parity rule | "Anything only visible after a click must exist in the export" is a testable invariant we do not test | Keep, cheap |
| Import fidelity ledger | Only if we add draw.io/Excalidraw import; the ledger is the part worth copying, not the parser | Later, gated |
| Semantic `pattern` field | Good idea, but it only pays off once there are types for it to select. Today it is taxonomy with no renderer | Later, gated |
| Per-type reference files, router cap | Needed at about the sixth type, not at four. Premature now | Later, gated |
| Export presets | Cheap and immediately useful, but no user has asked for a slide or an OG image | Later, gated |
| PDF export | PNG at scale 2 covers the reports we generate; no `@media print` exists in `static-export.ts` today | Skip until asked |
| Verifier per type, adversarial fixture | The discipline is worth it; 42 verifiers for 52 types is a maintenance bill we cannot staff | Keep for our types only |
| `policy.json` plus a gate-consistency test | Real, but `docs-sync` already covers the failure mode that actually bit us | Skip for now |
| Design profiles per brand | A feature for teams we do not have yet | Skip |
| The other 44 diagram types | Domain fit is the filter, not ambition (§4) | Skip |

### 13.1 If only three things ship

1. **Focal flag on nodes.** Cap at 2, accent stroke, warning code above the cap. It is the only item
   here that changes every existing map on the day it lands, and it is small.
2. **Docs-sync test.** It fails on day one with the four drifts already in §11, so it proves itself
   before it protects anything.
3. **Heatmap and treemap, reading coverage and file sizes.** They are the two charts that answer a
   question people already ask about a codebase, and both draw from data the tool collects anyway.

Everything else can wait for a reason to exist: a user asking, a bug report, or a type count that
makes the single-file guide unmanageable.

### 13.2 What would not improve anything

Stated plainly, because the catalogue is seductive:

- More types without verifiers. That is how `FORMAT.md` drifted four ways.
- A chart that needs new collection before it can draw. The value was supposed to be that the reports
  already exist.
- Any second taxonomy (patterns, profiles, presets) before the first one has users.
- Copying their prose volume. 10,700 lines of reference text is a product decision about writing, not
  about drawing, and we generate our reference instead.

### 13.3 The honest cost estimate

Measured starting points: `layout.ts` is 2,203 lines, `layout-quality.ts` already exists as the place
for the connector checks, `static-export.ts` writes an HTML index plus one image per map (a folder,
not a file), and `schema.ts` is `.strict()`, so `type: chart` is a breaking change for old readers.
That last one is the real gate on all chart work, and it is a decision, not an estimate.
