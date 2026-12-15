# Map and file format

All files are UTF-8, LF, schema version `1`, and reject unknown keys. Map IDs are
lowercase path segments without `.vmap.yaml` (for example `auth/login-flow`).

## Map frontmatter

Every map has:

```yaml
schema: 1
title: Login flow
level: feature        # overview | feature | detail
type: graph           # graph | sequence | erd | mermaid
summary: One sentence ending in a period.
direction: right      # right | down | left | up (graph only)
layoutEngine: legacy  # legacy (default) | elk (graph only)
```

Optional: `phase`, `tags`, `notes`, `walkthrough`, `groups`, `participants`,
`steps`, `fragments`, `entities`, `relations`, `source`, `layoutEngine`.

`layoutEngine` picks the layout engine for one map. It falls back to
`theme.layoutEngine`, and the CLI `check` scores the map with the engine it
names.

`level` drives caps: overview 9 soft / 12 hard nodes, feature 10 soft / 16 hard,
detail 16 soft / 20 hard. Above a level hard cap is an error (`E017`), above 30
nodes is an error (`E015`), and more than max 2 edges per node is an error
(`E018`).

## Graph nodes

```yaml
nodes:
  - id: auth-api
    label: POST /api/login
    kind: api
    group: backend
    status: built
    description: Checks credentials and sets a session cookie.
    plain: The server checks your details and remembers you.
    refs:
      - path: src/routes/auth.ts
        symbol: loginHandler
        lines: [12, 28]
    tags: [auth]
    phase: auth-mvp
    drill: auth/login-flow
    shape: rounded      # optional (auto by kind)
    color: violet       # optional (auto by kind)
    icon: globe         # optional (auto by kind), "none" hides
```

- Node kinds: `ui`, `page`, `component`, `api`, `service`, `module`, `function`,
  `file`, `database`, `queue`, `cache`, `storage`, `external`, `actor`,
  `decision`, `process`, `config`, `note`, `custom`.
- Statuses: `planned`, `built`, `deprecated`.
- Refs: required for every kind except `external`, `actor`, `decision`, `note` and
  `custom`, unless the status is `planned`.
- `id` matches `^[a-z][a-z0-9-]{0,47}$` and is unique per map; reserved ids are blocked.
- `refs[].path` is project-relative, no `..`, and must exist. A symbol must exist
  in the scanned TS/Python facts for that path.
- `lines` are optional and must be a `[start, end]` pair.
- Appearance: `shape`, `color` and `icon` are optional. Leave them out to derive
  the look from `kind`; `icon: none` hides the icon. Use `null` in an
  `update_node` patch to clear a field back to auto.
- Shapes: `rounded`, `rect`, `pill`, `cylinder`, `hexagon`, `diamond`, `ellipse`,
  `parallelogram`, `note`.
- Colours: `blue`, `violet`, `teal`, `green`, `lime`, `amber`, `orange`, `red`,
  `rose`, `slate`.
- Icons: `user`, `users`, `globe`, `browser`, `mobile`, `server`, `layers`,
  `package`, `function`, `code`, `file`, `database`, `queue`, `cache`, `drive`,
  `cloud`, `lock`, `key`, `mail`, `search`, `clock`, `chart`, `shield`,
  `heartbeat`, `refresh`, `alert`, `branch`, `gear`, `note`, `card`, `webhook`,
  `link`.
- Appearance survives every export except Mermaid and Excalidraw icons: Mermaid
  maps the shapes and explicit colours, Excalidraw approximates cylinder and
  hexagon as rectangles and carries no icons.

Edges:

```yaml
edges:
  - from: login-form
    to: auth-api
    label: email + password
    kind: calls
```

Edge kinds: `calls`, `reads`, `writes`, `imports`, `data`, `event`, `depends`,
`returns`, `flow`, `contains`.

Groups are visual boundaries:

```yaml
groups:
  - id: backend
    label: Server
    kind: boundary     # boundary | layer | team
    color: green      # optional, same palette as nodes
```

- Group kinds: `boundary`, `layer`, `team`.
- Group `color` is optional and uses the same colour list as nodes. It tints the
  panel, border and label.

## Sequence and ERD

Sequence maps use `participants` (`id`, `label`, `kind`), `steps` (`from`, `to`,
`label`, `kind`: `call`/`return`/`async`/`note`) and optional `fragments`
(`kind`: `alt`/`opt`/`loop`/`par`, `from_step`, `to_step`).

ERD maps use `entities` with `fields` (`name`, `type`, `key`: `pk`/`fk`/`unique`,
optional `ref` such as `users.id`) and `relations` (`from`, `to`, optional
`card` and `label`).

- Cardinalities: `1..1`, `1..n`, `n..1`, `n..n`.

Mermaid maps store `source` and require the first token to be a supported
Mermaid diagram type.

## Walkthrough

```yaml
walkthrough:
  - focus: [login-form, auth-api]
    text: The person submits credentials.
```

## Notes

```markdown
---
schema: 1
title: Why sessions
maps: [auth/login-flow]
nodes: [auth/login-flow#auth-api]
---

Markdown body. Use [[auth/login-flow#node-id]] to link nodes.
```

## Change entries

`changes/YYYYMMDD-HHmm-slug.md`:

```markdown
---
schema: 1
id: 20261104-1307-plan-login-rate-limiting
title: Plan login rate limiting
date: 2026-11-04T13:07:59+05:30
type: plan             # feature | fix | refactor | plan | docs
phase: hardening
author: agent:claude-code
maps: [auth/login-flow]
bases:
  auth/login-flow: 9bafd2e8a2d6a3ff70ad713e5e5dc6fbfd540702
commit: b420df4
delta:
  added_nodes: [auth/login-flow#rate-limit]
  modified_nodes: [auth/login-flow#auth-api]
  removed_nodes: []
  added_edges: 1
  removed_edges: 0
---

## What changed
...
## Why
...
## How it works
...
## Watch out
...
```

`bases` is the revision the delta was computed against and powers “View diff”.

## Layout sidecar

`.vibemap/layouts/<map>.layout.json` is machine-owned:

```json
{
  "schema": 1,
  "map": "auth/login-flow",
  "nodes": { "auth-api": { "x": 100, "y": 40, "w": 180, "h": 60, "pinned": true } },
  "annotations": [{ "id": "s1", "type": "sticky", "x": 20, "y": 30, "text": "Keep" }],
  "viewport": { "x": 0, "y": 0, "zoom": 1 }
}
```

Annotation types: `sticky`, `rect`, `ellipse`, `arrow` (with `x2`/`y2`), `text`
and `freehand` (with `points`).

## Phases

```yaml
schema: 1
phases:
  - id: auth-mvp
    title: Auth MVP
    goal: Users can sign in.
    status: done
    started: 2026-11-04
    finished: 2026-11-04
    snapshot: b420df4
```

## Locks

`locks.json` maps `<map>#<node>` to the sha1 at lock time. Human edits through
the viewer auto-lock; agents get `E009` if their base hash differs.
