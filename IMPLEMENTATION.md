# Implementation strategy

How to land the work recommended in `research.md` §13 without breaking the repo.

Scope: the six items that are genuinely worth it (focal flag, docs gate, per-type budgets,
connector rules, chart types, export parity). The other 46 diagram types, PDF export, brand
profiles and a policy file are out of scope on purpose; see §7.

Status today: stage 0 is shipped in this change. Stages 1 to 5 are specified, not implemented.
Nothing under `src/` was modified.

Checked after the stage 0 change: `npm run typecheck` exits 0, and
`npx vitest run --exclude test/layout/screens.test.ts` reports 21 files and 139 tests passing. Before
the change the same command reported 20 files and 124 tests, so the two new files add 15 tests and
change none of the old ones.

---

## 0. Ground rules

These are the rules that make "nothing breaks" a property rather than a hope.

1. **`main` is green after every commit.** `npm run typecheck` and the suite pass before a stage
   is called done. No stage leaves a failing test behind for the next stage to pick up.
2. **One stage, one commit, one test file that fails before the change and passes after it.**
   If the test passes before the change, it is not testing the change.
3. **Additive only, until stage 4.** New map keys are optional with defaults, so every existing
   `.vmap.yaml` still parses. No key is renamed, no enum value removed, no default changed.
4. **Warnings before errors.** A new rule ships as a warning, runs clean over `fixtures/ts-web`
   and the seeded fuzz for one release, and only then becomes an error for the cases it caught.
5. **No new dependency.** Everything below is plain TypeScript over data we already compute.
6. **The doc is part of the change.** A stage that adds a map key or a type adds its row to
   `docs/FORMAT.md` in the same commit, because the docs gate (stage 0) now fails otherwise.

## 0.1 The compatibility policy this depends on

`src/core/schema.ts` uses `.strict()` everywhere. That is correct, and it has one consequence worth
writing down before any new key lands:

- **Backward compatibility is guaranteed**: a new binary reads every existing file, because new
  keys are optional and defaulted.
- **Forward compatibility is not**: an older binary reading a newer map fails. That is the price of
  catching typos. The fix is a clear error, not a schema bump.

So the policy is:

| Change | Schema version | What the old binary does |
|---|---|---|
| Optional node key (`focal`) | stays 1 | rejects the map, `E002` on the unknown key |
| New map type (`chart`) | stays 1, type is self-declared | rejects it as an unknown union member |
| Renamed key or changed meaning | 2 plus a migration in `doctorProject` | rejects it |

The one thing to add in stage 1 is the error text. Today an unknown map type surfaces as a zod
union error. It should say: `This map uses type "chart", which this version does not support. It
needs vibemap >= 0.2.0.` That turns a confusing parse failure into an upgrade instruction, and it
is tested in stage 4.

---

## 1. Stages

Order matters because of two dependencies: the chart work needs the compatibility decision from
stage 1, and heatmap and treemap reuse the bar primitives from stage 4.

| Stage | Item | Size | Files touched | Gate |
|---|---|---|---|---|
| 0 | Docs truth gate, export parity | S | `test/docs-sync.test.ts`, `test/export-parity.test.ts`, `docs/FORMAT.md` | new tests |
| 1 | Focal node | S | types, schema, defaults, render, `MapCanvas`, palette, validate, guide, FORMAT | `npm run check` |
| 2 | Per-type budgets, surface computed metrics | S | `budgets.ts` (new), validate, guide, FORMAT | fixtures clean |
| 3 | Connector rules as warnings | M | `connector-rules.ts` (new), validate, FORMAT | fixture sweep 0 |
| 4 | Chart contract plus `bar` end to end | M | types, schema, maps, `chart-layout.ts`, `chart-render.ts`, `chart-verify.ts`, validate, viewer, export, guide | full suite |
| 5 | Heatmap and treemap | M each | as stage 4, one kind per commit | full suite |

Target: stage 0 and 1 in the same afternoon, stage 2 the same week, stage 3 only after measuring,
stage 4 as a branch you can abandon.

---

## 2. Stage 0, shipped now

### What was wrong

`docs/FORMAT.md` disagreed with the code in eight places. Measured, not guessed:

| Claim | Doc said | Code says |
|---|---|---|
| level caps | 25/3, 30/5, 36/8 | `defaults.ts` 9/12, 10/16, 16/20 |
| hard limit | "above 36" | `hardMaxNodes: 30` |
| node kinds | 13 kinds including `data` | 19 kinds in `NODE_KINDS`, no `data` |
| statuses | built, partial, planned, deprecated | planned, built, deprecated |
| group kinds | boundary, subsystem, trust | boundary, layer, team |
| directions | right, left, up, down | right, down, left, up |
| id rule | `^[a-z][a-z0-9-]*$` | `ID_RE` caps ids at 48 characters |
| ERD fields | `nullable`, `default`, key `bool`, `card: 1-1` | no such keys, cardinality `1..1` |

### What changed

- `docs/FORMAT.md`: the claims corrected, the edge list relabelled `Edge kinds:`, the refs rule
  stated as code enforces it (14 kinds require refs unless `planned`), group kinds and cardinalities
  given their own bullets.
- `test/docs-sync.test.ts`: ten assertions that read `types.ts`, `defaults.ts` and `schema.ts` and
  compare them to the doc, plus one planted-drift test proving the parser can fail.
- `test/export-parity.test.ts`: five assertions on a real export in a temp project. Every map title,
  every node label, one SVG per map, and the guard that refuses to export into the project root.

### Why this cannot break anything

No file under `src/` was touched. The only shipped risk is a doc that is now correct.

### How to see the gate work

```bash
# passes
npx vitest run test/docs-sync.test.ts

# now break the doc on purpose: change "overview 9 soft / 12 hard" to 13
# and run again. Expected failure:
#   overview caps: expected '… overview 9 soft / 13 hard …' to contain 'overview 9 soft / 12 hard'
# revert the edit
```

That drill is the whole point of the stage: you can watch the gate catch the exact class of drift
that already shipped twice.

---

## 3. Stage 1, focal node

The item that changes every existing map on the day it lands, for the smallest amount of code.

### Data and code

| File | Change |
|---|---|
| `src/core/types.ts` | `focal?: boolean` on `VibeNode` |
| `src/core/schema.ts` | `focal: z.boolean().optional()` in `NodeSchema`. `NodeDraftSchema` and `update_node` inherit it automatically |
| `src/core/defaults.ts` | `accent: '#e03131'` in theme colours, plus `DEFAULT_THEME_YAML` |
| `src/core/render.ts` | focal node stroke uses the accent and emits `data-focal="true"` |
| `viewer/src/canvas/MapCanvas.tsx` | stroke override at the existing `strokeForEvidence` call site |
| `viewer/src/canvas/palette.ts` | accent token, light and dark |
| `src/core/validate.ts` | `W122` when a map has more than `limits.maxFocal` focal nodes |
| `src/core/defaults.ts` | `limits.maxFocal: 2`, with a schema default |
| `src/agent-kit/guide.ts` | one rule line: at most two focal nodes, it is not a status |
| `docs/FORMAT.md` | one bullet under graph nodes |

### Why layout cannot move

`focal` is render-only. The layout engine never reads it, so geometry is unchanged. That is not an
assumption, it is a test:

```ts
// test/focal.test.ts
const withFocal = { ...map, nodes: map.nodes.map((n, i) => (i === 0 ? { ...n, focal: true } : n)) };
expect(layoutMap(withFocal, theme)).toEqual(layoutMap(map, theme));
```

If that ever fails, something started reading presentation state during layout, which is the real
regression this test guards.

### Tests to add

`test/focal.test.ts`, seven cases:

1. `NodeSchema` accepts `focal: true`; rejects `focal: 'yes'` and `focal: 1`.
2. `update_node` with `set: { focal: true }` round-trips through `applyOpsToContent`.
3. `validateProject` emits `W122` for three focal nodes, and nothing at two.
4. `renderSvg` marks exactly the focal nodes with `data-focal="true"`, and the count equals the input.
5. Rendering a map with no focal nodes produces no `data-focal` attribute and no accent stroke.
6. Layout equivalence: adding `focal` does not change `GraphLayout` (above).
7. Export parity: the accent survives `staticExport` in the per-map SVG.

### What could break, and why it will not

| Risk | Mitigation |
|---|---|
| Colour contrast on the hand-drawn skin | the accent is used as a stroke only, same width as the existing stroke, so it cannot reduce legibility of the fill |
| Dark theme | palette has an explicit dark token; test 4 runs both themes |
| Old maps | no existing map gains the key, so nothing is rewritten |
| Agent guide size | one line, and the guide test already snapshots the generated file |

### Verify by eye

```bash
npm run dev:web
```

Open a feature map, set `focal: true` on one node in the inspector (or by patch), confirm one
accent ring appears, and confirm the other nodes keep their kind colour.

---

## 4. Stage 2, budgets and the metrics we already compute

Two cheap wins in one stage, because both are pure additions to `validate.ts`.

### 4.1 The finding that makes this stage small

`layout-quality.ts` already computes `portViolations` (12px attach-point spacing), `labelsOutsideBounds`
and `bends`. `test/layout/acceptance.test.ts` already asserts `portViolations === 0` across the six
repo fixtures. But `validate.ts` only surfaces five hard metrics plus `W121`, so a real map can ship
with ports 3px apart and `vibemap check` says nothing. That is a warning code with no work behind it.

| New code | Condition | Source metric |
|---|---|---|
| `W123` | `portViolations > 0` | existing |
| `W124` | `labelsOutsideBounds > 0` | existing |

### 4.2 Budgets

New `src/core/budgets.ts`, constants rather than config, so no config schema churn:

```ts
export const TYPE_BUDGETS = {
  sequence: { participants: 5, fragments: 2, nesting: 1 },
  erd: { entities: 8, fieldsPerEntity: 8, foreignKeys: 6 },
} as const;
```

| New code | Condition |
|---|---|
| `W126` | sequence above participants, fragments or nesting budget |
| `W127` | ERD above entities, fields or foreign keys budget |

### 4.3 Measure before you ship the number

Their numbers are a starting point, not a verified fit for our fixtures. Before enabling anything:

```bash
cd fixtures/ts-web && node ../../dist/cli.js check
```

Count participants and entities in the fixture maps first. If a fixture already exceeds 5 or 8, the
shipped threshold becomes `observed + 1`, or the warning is skipped for maps that carry a `phase`.
A warning that fires on the example maps trains people to ignore warnings, which is worse than no
warning.

### Tests to add

`test/budgets.test.ts`, six cases:

1. A sequence map with 6 participants warns `W126` once; 5 participants does not.
2. Two fragments warn; one does not; a fragment nested inside another warns.
3. An ERD with 9 entities warns `W127`; a 9th field warns; a 7th FK warns.
4. Every fixture map validates with zero new warnings (the regression assertion).
5. `W123` fires for a crafted layout with two ports 4px apart, and not at 14px.
6. `W124` fires for a label whose box leaves the canvas.

---

## 5. Stage 3, connector rules

Their six rules, measured against what we already enforce:

| Rule | Today | Work |
|---|---|---|
| 1. Orthogonal only, rounded elbows | A* router emits elbows, nothing checks | new check |
| 2. Label on opaque mask, 6 to 10px gap | labels are boxes, gap not measured | new check |
| 3. No shared strokes, 12px offsets | `portViolations` covers attach points only | partial |
| 4. Fan attach points | `portViolations`, already 0 on fixtures | surface as `W123` (stage 2) |
| 5. No transit behind a non-endpoint box | `edgeNodeCrossings` hard error | done |
| 6. Mask before node in paint order | render order is fixed in `renderSvg` | assertion only |

So stage 3 is really two checks, not six. New `src/core/connector-rules.ts`, a pure function over a
`GraphLayout`, no layout changes:

```ts
export interface ConnectorViolation { rule: 1 | 2; edge: string; detail: string }
export function connectorViolations(layout: GraphLayout, theme: Theme): ConnectorViolation[]
```

Wired into `validate.ts` as `W130` (off-axis segment) and `W131` (label gap outside 6 to 10px).

### Tests to add

`test/connector-rules.test.ts`, reusing the layout builders in `test/layout-quality.test.ts`:

1. A diagonal segment yields one rule 1 violation; an axis-aligned elbow yields none.
2. A label 3px from its segment yields rule 2; 8px passes; 14px yields rule 2 again.
3. A label sitting on the line yields rule 2.
4. All six fixtures yield zero violations (measure first; if one fails, fix the layout, do not
   relax the test).
5. The 100-seed fuzz graphs from `fixtures.test.ts` stay at zero rule 1 violations.
6. Layout determinism is unchanged (same double-run equality already in `fixtures.test.ts`).

Rule 5 is not enforceable as a test without a fixture that violates it, because the router already
produces zero edge-node crossings. Leave it as the existing `E-HARD-LAYOUT`.

---

## 6. Stage 4, the chart contract

This is the stage that needs a decision, so it goes last among the small ones.

### 6.1 The decision

`MapSchema` is a discriminated union on `type`, and `MAP_TYPES` has four members. Adding `chart`:

- keeps `schema: 1`, because the type is self-declared per file;
- changes `MAP_TYPES`, which `MapSummary`, the agent guide table, the viewer tab and `FORMAT.md`
  all read, so every one of them needs its `chart` branch in the same commit;
- makes older binaries fail on the file. That is accepted and made legible by the improved error
  from stage 1.

If you would rather not touch `MAP_TYPES`, the alternative is a separate generator that writes
ordinary `graph` maps with note nodes for bars. Do not do that. A chart that lies about being a
graph cannot be verified.

### 6.2 Files

| File | Change |
|---|---|
| `src/core/types.ts` | `ChartMap`, `ChartSpec`, `ChartBar`, add to `VibeMap` and `MAP_TYPES` |
| `src/core/schema.ts` | `ChartMapSchema` strict, `ChartSpecSchema` strict, add to the union |
| `src/core/maps.ts` | clear error for unknown `type` before zod runs |
| `src/core/chart-layout.ts` | new: marks positioned from declared values, no data invention |
| `src/core/chart-render.ts` | new: SVG, uses theme roles, one accent mark |
| `src/core/chart-verify.ts` | new: recompute totals, area and ramp; returns issues |
| `src/core/validate.ts` | call the verifier, `E130` total mismatch, `E131` unknown or missing value |
| `viewer/src/canvas/MapCanvas.tsx` | chart branch, read-only |
| `src/core/static-export.ts` | chart SVG plus a values table |
| `src/agent-kit/guide.ts` | one row in the type table, one data contract block |
| `docs/FORMAT.md` | `chart` section and the new type in the frontmatter comment |

### 6.3 The bar contract, minimal

```yaml
schema: 1
title: Bundle size, 0.1.0 to 0.2.0
type: chart
level: detail
chart:
  kind: bar
  unit: kB
  scale: linear
  focal: client-bundle
  bars:
    - { label: api, value: 412 }
    - { label: editor, value: 238 }
```

Rules the verifier enforces, in order of importance:

1. Every mark's rendered length is proportional to `|value|` within 0.5px.
2. A declared total equals the sum of its parts, or `E130`.
3. Unknown is drawn as unknown, never as zero.
4. At most one focal mark.
5. `source` is optional, but when present it is shown in the footnote and checked by `drift`.

### Tests to add

`test/chart/bar.test.ts`, eight cases, and `test/chart/contract.test.ts`, four:

| Case | Assertion |
|---|---|
| parse | minimal map parses; `kind: pie` rejects with a named error |
| proportion | 412 against 238 yields a length ratio within 0.005 |
| zero | `value: 0` draws a zero-length mark, not a missing one |
| negative | negative values reject for bar, accept for waterfall deltas |
| total | waterfall whose end label disagrees with its deltas yields `E130` |
| focal | two focal marks yields `W133` |
| determinism | two layouts are identical |
| svg | output contains one mark per bar, `data-value` on each |
| contract | unknown `type` error names the type and the minimum version |
| contract | `chart` with no `bars` rejects |
| contract | existing four map types still parse unchanged |
| contract | full suite and fixtures unchanged |

### Why existing maps cannot break

The union gains a member; the four existing members are untouched. `MAP_TYPES` is only read for
iteration and display. The regression proof is the full suite plus the fixture sweep, both of which
already exist.

---

## 7. Stages 5 and beyond

**Heatmap** (stage 5): matrix of declared values, monotone ink ramp, focal cell excluded from the
ramp scale so an outlier does not flatten the rest, footnote naming any excluded row. Verifier:
opacity monotone in value, cell count equals rows times columns.

**Treemap** (stage 5): squarified layout, area proportional to value within 1 percent, label only
when the cell fits. Verifier: sum of child areas equals the parent area.

**Not scheduled**, with the reason:

| Item | Why not |
|---|---|
| PDF export | no `@media print` exists in `static-export.ts`; PNG at scale 2 covers the reports |
| export presets | nobody has asked for a slide or an OG image yet |
| design profiles | a feature for teams we do not have |
| `policy.json` | the docs gate already covers the failure that actually happened |
| import extractors | only worth it when a user brings a draw.io file |
| semantic `pattern` field | a taxonomy with no renderer until several chart types exist |

---

## 8. How to verify, concretely

### 8.1 Automated

| Command | What it proves | Expected |
|---|---|---|
| `npm run typecheck` | nothing in the change is type-broken | exit 0 |
| `npx vitest run --exclude test/layout/screens.test.ts` | the whole suite, including the two new gates | all pass |
| `npx vitest run test/docs-sync.test.ts` | the format doc matches the code | 10 pass |
| `npx vitest run test/export-parity.test.ts` | the export carries every fact | 5 pass |
| `npx vitest run test/layout/acceptance.test.ts` | quality baseline on six fixtures, ports at 0 | all pass |
| `npx vitest run test/layout/fixtures.test.ts` | determinism plus 100 seeded fuzz graphs | all pass |
| `npm run build:cli && cd fixtures/ts-web && node ../../dist/cli.js check` | the real CLI on the real fixtures | no errors, warnings unchanged |

`test/layout/screens.test.ts` is excluded from the default command because it writes PNGs into
`docs/screens/` and needs a built `dist/web` plus system Chrome. Run it deliberately, after
`npm run build:web`, when a change is meant to alter how a map looks; do not let it run in a loop
that leaves screenshots behind.

### 8.2 Manual, five minutes per stage

1. `npm run dev:web`, open a map, confirm the new visual fact appears (accent ring, warning list).
2. Export with `node dist/cli.js export --out ./site`, open `site/index.html` with the network off.
3. Toggle the OS theme and check the accent and the hand-drawn stroke in both.
4. `git diff --stat` and confirm only the files listed for that stage changed.
5. `git status` and confirm no `.vibemap/` file in the repo was modified by a test.

### 8.3 The regression drill

Before merging any stage, run this once:

```bash
git stash                # or check out the previous commit in a worktree
npx vitest run           # green
git stash pop
npx vitest run           # must also be green
```

If the second run needs an updated snapshot to pass, stop and read the diff. A snapshot change is
either the intended feature or a layout regression, and you must be able to say which.

---

## 9. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Older binary reads a newer map | certain, by design | confusing parse error | stage 1 error text names the key and minimum version |
| Budget warning fires on fixtures | medium | warnings become noise | measure first, thresholds above observed, skip maps with a phase |
| Focal changes layout | low | every map moves | equivalence test in stage 1 |
| Connector rule already violated by a fixture | medium | gate cannot ship as zero | enable per rule only after the sweep is 0, fix layout before relaxing |
| Chart verifier disagrees with the renderer | medium | false errors on honest charts | one source of truth: the layout computes marks from values, the verifier recomputes from the same declared values |
| Chart layout non-deterministic | low | snapshot churn | no Date, no random, double-run equality test |
| Heatmap with too many cells | medium | unreadable, slow export | cap at 200 cells, warn above it |
| Suite time grows past usefulness | low | slower feedback | charts add fixtures, not fuzz; keep each stage under 2s of new test time |
| Windows CRLF noise | certain | harmless | tests write to temp dirs; git warns only |

---

## 10. Definition of done, per stage

A stage is done when all six are true:

- the new test file fails without the change, with a message that names the actual defect;
- `npm run check` is green;
- `fixtures/ts-web` validates with the same warning count as before the stage;
- `docs/FORMAT.md` is updated and `test/docs-sync.test.ts` still passes;
- `git diff --stat` matches the file list for the stage, nothing else;
- the manual check in §8.2 was actually run and its result written in the commit message.

---

## 11. What is deliberately not in this document

No implementation of stages 1 to 5, and no test files for them. A test written against a function
that does not exist yet either fails or asserts nothing, and both are worse than a precise plan. The
two tests that are real are the two that needed no new feature: the docs gate and the export parity
check, and they are green today.

If you want stage 1 next, the sequence is: type, schema, theme token, renderer, validator, test file,
doc row, then `npm run check`.
