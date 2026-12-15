# VisuCode usage guide

![VisuCode logo](docs/images/logo.png)

This guide covers install, your first project, every viewer tab, agent setup,
all commands, the file layout, security and common questions. All screenshots
come from the demo project in `fixtures/ts-web`. Images live in `docs/images/`.

## Contents

1. [What you need](#what-you-need)
2. [Install](#install)
3. [Try the demo](#try-the-demo)
4. [Add VisuCode to your project](#add-visucode-to-your-project)
5. [Open the viewer](#open-the-viewer)
6. [Use the viewer](#use-the-viewer)
7. [Work with a coding agent](#work-with-a-coding-agent)
8. [Command reference](#command-reference)
9. [Map format basics](#map-format-basics)
10. [Files and git](#files-and-git)
11. [Share, review and CI](#share-review-and-ci)
12. [Security and privacy](#security-and-privacy)
13. [Troubleshooting](#troubleshooting)
14. [FAQ](#faq)
15. [Development and tests](#development-and-tests)

## What you need

- Node.js 22 or newer.
- Windows, macOS or Linux.
- Git for timeline, visual diff and PR summaries. VisuCode still works without it.
- A coding agent that can run a shell command or read files. Claude Code, Codex,
  Cursor, Copilot, Gemini, Windsurf and Aider have rules support built in.
- A local Chrome install if you want to run the browser tests.

You do not need an account, a server, an API key or an internet connection.

## Install

The package is marked private and is not on npm. Install it from the repo.

```bash
git clone https://github.com/TheDeductor/visu-code.git
cd visu-code
npm install
npm run build
npm link
vibemap --version
```

`npm link` puts a `vibemap` command on your PATH. The command name stays
`vibemap`, even though the product name is VisuCode.

If you do not want to link the command, call the built file directly:

```bash
node /path/to/visu-code/dist/cli.js --version
```

This guide writes `vibemap`. Replace it with
`node /path/to/visu-code/dist/cli.js` if you skipped `npm link`.

Check your setup at any time:

```bash
vibemap doctor
```

## Try the demo

The repo ships a small note taking app at `fixtures/ts-web` with two maps, a
note, a change log, phases and a lock example.

```bash
vibemap --root fixtures/ts-web check
vibemap --root fixtures/ts-web context --area auth
vibemap --root fixtures/ts-web view
```

`check` validates the project. `context` prints the short digest that an agent
reads. `view` starts the local server, prints a URL with a token and opens your
browser.

![Demo overview map in the viewer](docs/images/viewer-overview.png)

The Maps tab shows the map tree on the left, the canvas in the middle and the
inspector on the right.

## Add VisuCode to your project

Open your project folder and run:

```bash
cd /path/to/your-project
vibemap init --agents claude-code,codex,cursor,generic --yes
```

`init` creates:

- `.vibemap/` with subfolders for maps, layouts, notes, changes, boards and cache.
- `.vibemap/config.yaml`, `theme.yaml`, `phases.yaml` and `locks.json`.
- `.vibemap/AGENT_GUIDE.md` with rules for coding agents.
- Guarded rule blocks in the instruction files for the agents you chose.
- Claude Code hooks if you included `claude-code`. Add `--no-hooks` to skip them.
- A first scanner run, unless you pass `--skip-scan`.

`init` never overwrites your files or commits anything. Guarded blocks start
with `<!-- vibemap:start -->` and end with `<!-- vibemap:end -->`.

Next, turn the scanner facts into a map:

```bash
vibemap bootstrap
```

This writes `.vibemap/BOOTSTRAP_PROMPT.md`. It contains a summary of routes,
models, entry points, env names and dependencies, plus clear steps. Paste the
file into your agent. Print it in the terminal with:

```bash
vibemap bootstrap --stdout
```

You can also create a map file yourself:

```bash
vibemap map new auth/login-flow --type graph --title "Login flow" --level feature
```

Then open the viewer:

```bash
vibemap view
```

Useful `view` options:

| Option | Meaning |
| --- | --- |
| `--port <port>` | Port to use. Default is 4317. It moves to the next free port if busy. |
| `--host <host>` | Bind address. Loopback by default. |
| `--no-open` | Do not open a browser. Copy the URL from the terminal. |

The URL contains a one-session token. Restart `vibemap view` to get a new token.

## Open the viewer

On the first visit, the viewer shows a five step tour.

![Welcome tour in the viewer](docs/images/viewer-tour.png)

The top bar shows the project name, the current map, tabs, the validation chip
and the mode switch. The bottom of the left panel shows coverage and the
version.

Press `?` at any time to see all keyboard shortcuts.

## Use the viewer

### Maps and canvas

Select a map in the left tree. The canvas draws it with the layout engine.
Nodes show an icon, label and kind based on the map, and the inspector shows
the map summary and counts.

![Login flow map with groups and node kinds](docs/images/viewer-login-flow.png)

Solid nodes are built and linked to code. Dashed nodes are planned. Groups are
drawn as dashed panels around their member nodes.

Small dots and badges on the map tree tell you the state:

- Red badge: validation errors on that map.
- Grey badge: warnings on that map.
- Blue dot: code changed since the map was last updated.
- Dark dot: the map file is invalid and the last good version is shown.

### Select a node

Click a node on the canvas. The inspector shows its evidence status, code
refs, connections, history and notes.

![Node inspector with evidence and code refs](docs/images/viewer-node-inspector.png)

Select a code ref to preview the file lines. You can also copy an agent prompt
for the node, open related notes, or lock the node.

Evidence states:

| State | Meaning |
| --- | --- |
| verified | The file and symbol exist in the scanner facts. |
| declared | The ref exists, or the node has no ref and needs one. |
| stale | The referenced file or symbol is gone. |
| planned | The node is marked `status: planned` and needs no refs. |

### Walkthrough

If a graph map has a `walkthrough` list, the inspector shows a start button.

![Walkthrough step focused on one node](docs/images/viewer-walkthrough.png)

A walkthrough focuses one set of nodes at a time and shows a short text. Use
the arrow buttons, Play or Pause, or the space bar and arrow keys.

### Edit mode

Switch the top bar from View to Edit, or press `e`. The inspector turns into a
form where you can change:

- Label, kind and status.
- Description, plain language note and tags.
- Appearance: shape, colour and icon. Leave them on auto to use the defaults
  for the node kind.
- Code refs: path and symbol.
- Lock state and delete.

![Edit mode with appearance controls](docs/images/viewer-edit.png)

In edit mode the canvas toolbar shows:

- Add node: add a node to the map.
- Connect: pick a source node, then a target node, to add an edge.
- Add note: add a sticky note or annotation.
- Reset layout: clear pinned positions and notes for this map.
- Done: return to view mode.

Drag a node to pin it. Pinned positions are saved in the layout sidecar and
survive the next layout. Human edits through the viewer lock the node against
agent edits by default.

Changes to the map file are written in small steps and checked. If the file
changes on disk while you edit, the viewer asks whether to load it or keep your
draft.

### Changes

The Changes tab lists change entries, newest first.

![Changes tab with entry text and deltas](docs/images/viewer-changes.png)

Each entry has a title, type, phase, commit state, node deltas, linked maps and
sections for what changed, why, how it works and what to watch out for. Use
View diff to see the map before and after, and Open map to jump to the map.

### Visual diff

![Visual diff with added and modified nodes marked](docs/images/viewer-diff.png)

The diff compares the map at the change base or commit with the current map.
Added, removed and modified nodes get badges and colours. Use the brackets on
the canvas to step through changed nodes.

### Timeline

The Timeline tab shows commits as filled ticks and local journal points as thin
ticks for the open map.

![Timeline with history rows](docs/images/viewer-timeline.png)

Select a point to view the map at that moment. Compare with now opens a diff.
Back to now returns to the current version.

### Phases

The Phases tab shows roadmap phases as cards.

![Phases tab with progress cards](docs/images/viewer-phases.png)

Each card shows the goal, status, progress and planned node count. You can add
a phase, start it, finish it (which records a snapshot), view the snapshot and
filter the canvas to nodes in that phase. Assign a phase to nodes with the
`phase` field or set a map level phase.

### Notes

The Notes tab renders Markdown files from `.vibemap/notes/`.

![Notes tab with linked nodes](docs/images/viewer-notes.png)

Links like `[[auth/login-flow#auth-api]]` jump to a node in a map. You can
create a note and edit it in place. Keep long reasoning here and keep maps
small.

### Coverage

The Coverage tab shows how much of the scanned code is referenced by at least
one map.

![Coverage tab with gaps and copy prompt buttons](docs/images/viewer-coverage.png)

It shows the total percent, a breakdown by directory, nodes that are declared
or planned, and files with no map. Copy prompt copies a ready prompt for your
agent to close a gap.

### Export

Use the download icon in the top bar to export the current map.

![Export menu in the top bar](docs/images/viewer-export.png)

Formats in the viewer: SVG, Mermaid, Markdown and Excalidraw. From the command
line you can also export PNG and a full static site:

```bash
vibemap render auth/login-flow --format svg --out login.svg
vibemap render auth/login-flow --format png --out login.png
vibemap render auth/login-flow --format mermaid
vibemap export --static site
```

`vibemap export --static site` writes a read-only, self-contained folder with
`index.html`, `data.json` and one SVG per map. It has no login and no server.

### Other map types

Sequence maps show participants and ordered messages.

![Sequence map with lifelines](docs/images/viewer-sequence.png)

ERD maps show entities, fields and relations.

![ERD map with entities and relations](docs/images/viewer-erd.png)

Mermaid maps store Mermaid source and show it with a copy button. Format
details for all map types are in [docs/FORMAT.md](docs/FORMAT.md).

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Ctrl` or `Cmd` + `K` | Search maps, nodes, changes and notes |
| `G` then `M`, `C`, `T`, `P`, `N` or `V` | Switch section |
| `E` | Toggle edit mode |
| `B` | Toggle beginner mode |
| `F` | Fit the diagram to the screen |
| `[` or `]` | Previous or next changed node |
| `Space` | Play or pause a walkthrough |
| `Left` or `Right` | Step a walkthrough |
| `Esc` | Clear selection or close a dialog |
| `?` | Show the shortcut dialog |

## Work with a coding agent

VisuCode does not include an LLM. It gives your agent small, checked tools and
files to work with.

### Rules for agents

```bash
vibemap init --agents claude-code,codex,cursor,copilot,gemini,windsurf,aider,generic
vibemap agents list
vibemap agents add cursor
vibemap agents sync
```

Supported targets and rule files:

| Target | File |
| --- | --- |
| `claude-code` | `CLAUDE.md` |
| `codex` | `AGENTS.md` |
| `cursor` | `.cursor/rules/vibemap.mdc` |
| `gemini` | `GEMINI.md` |
| `windsurf` | `.windsurf/rules/vibemap.md` |
| `generic` | `AGENTS.md` |
| `copilot` | `.github/copilot-instructions.md` |
| `aider` | `CONVENTIONS.md` |

`vibemap agents sync` rewrites the managed blocks and the agent guide. It keeps
your text outside the managed blocks.

### The loop

```bash
# 1. Read the map context for the area you will edit.
vibemap context --area src/auth

# 2. Patch maps with a JSON ops file. Preview first.
vibemap patch auth/login-flow --file ops.json --dry-run
vibemap patch auth/login-flow --file ops.json

# 3. Validate.
vibemap check --json

# 4. Record the change.
vibemap change add \
  --title "Add login rate limiting" \
  --why "Repeated password attempts were unlimited." \
  --maps auth/login-flow \
  --how "The limiter runs before a session row is created." \
  --watch-out "Limits are per IP for now." \
  --type feature \
  --phase hardening

# 5. After you commit, attach the commit SHA.
vibemap change seal
```

Example ops file:

```json
{
  "ops": [
    {
      "op": "add_node",
      "node": {
        "id": "rate-limit",
        "label": "Rate limiter",
        "kind": "service",
        "status": "planned"
      }
    },
    {
      "op": "add_edge",
      "edge": { "from": "auth-api", "to": "rate-limit", "kind": "depends" }
    },
    {
      "op": "update_node",
      "id": "auth-api",
      "set": { "description": "Checks credentials and throttles attempts." }
    }
  ]
}
```

Ops are atomic. If one op fails validation, nothing is written. Writes preserve
YAML comments and key order. You can also edit map YAML by hand, then run
`vibemap check`.

Available ops: `add_node`, `update_node`, `remove_node`, `rename_node`,
`add_edge`, `update_edge`, `remove_edge`, `add_group`, `update_group`,
`remove_group`, `set_meta`, `set_walkthrough`, `add_step`, `add_entity`,
`add_field`, `add_relation` and `set_source`.

To clear a style field back to auto, set it to `null`:

```json
{ "op": "update_node", "id": "auth-api", "set": { "color": null } }
```

### MCP server

Register a stdio server in your MCP client. With `vibemap` on PATH:

```json
{
  "mcpServers": {
    "vibemap": {
      "command": "vibemap",
      "args": ["--root", "/absolute/path/to/project", "mcp"]
    }
  }
}
```

Without `npm link`, use the build output:

```json
{
  "mcpServers": {
    "vibemap": {
      "command": "node",
      "args": ["/absolute/path/to/visu-code/dist/cli.js", "--root", "/absolute/path/to/project", "mcp"]
    }
  }
}
```

MCP tools: `vibemap_context`, `vibemap_inspect`, `vibemap_check`,
`vibemap_get_map`, `vibemap_list_maps`, `vibemap_patch`, `vibemap_suggest` and
`vibemap_change_add`. Resources: `vibemap://maps/<id>` and
`vibemap://notes/<path>`.

### Claude Code hooks

`vibemap init --agents claude-code` adds hooks to `.claude/settings.json`:

- PostToolUse after edits: runs `vibemap hook post-edit` and records touched files.
- Stop: runs `vibemap hook stop` and exits with code 2 while tracked files are unpatched.
- PreToolUse on Bash: runs `vibemap hook pre-commit` and exits 2 on check errors.

If the binary is not on PATH, use the absolute `node .../dist/cli.js hook ...`
form in the settings file. Pass `--no-hooks` if you do not want hooks.

### Git hooks

```bash
vibemap init --git-hooks
```

This installs pre-commit and post-commit hooks that check maps and seal changes.
Review them before you commit. `vibemap eject` removes agent rules and hooks but
keeps your `.vibemap` data.

## Command reference

Global options:

- `--root <dir>`: project folder. Default is the nearest parent with `.vibemap/`.
- `--json`: machine readable output where supported.
- `--yes`: accept defaults for commands that support it.

Commands:

| Command | What it does |
| --- | --- |
| `vibemap init` | Create `.vibemap/`, guide, rules and optional hooks. |
| `vibemap bootstrap` | Write a mapping prompt for an agent. Use `--stdout` to print it. |
| `vibemap scan` | Rebuild scanner facts. Use `--full` to re-parse every file. |
| `vibemap context` | Compact digest. Use `--area`, `--map` and `--budget`. |
| `vibemap view` | Start the local viewer and live server. |
| `vibemap check` | Validate maps, notes, changes, phases, layouts, evidence and layout quality. Options: `--strict`, `--json`, `--fix`. |
| `vibemap drift` | Show code changed since maps were touched. |
| `vibemap suggest` | List gaps worth mapping. |
| `vibemap map new <id>` | Create a map skeleton. Options: `--type`, `--title`, `--level`, `--direction`. |
| `vibemap patch <map>` | Apply ops from `--file`, `--dry-run`, `--base-rev`, `--json`. |
| `vibemap inspect <map>` | Layout report with overlaps, crossings and box sizes. |
| `vibemap change add` | Record a change with auto delta. Options: `--title`, `--why`, `--maps`, `--how`, `--watch-out`, `--type`, `--phase`, `--author`. |
| `vibemap change list` | List change entries, newest first. |
| `vibemap change show <id>` | Show one entry. |
| `vibemap change seal` | Attach the current git commit to the newest entry. |
| `vibemap phase add` | Add a planned phase. Option: `--goal`. |
| `vibemap phase start <id>` | Mark a phase active. |
| `vibemap phase done <id>` | Finish a phase and record a snapshot. |
| `vibemap phase list` | List phases with progress. |
| `vibemap lock <map#node>` | Lock a node against agent edits. |
| `vibemap unlock <map#node>` | Remove a lock. |
| `vibemap render <map>` | Export one map. Options: `--format svg\|png\|excalidraw\|mermaid\|md`, `--out`. |
| `vibemap export --static <dir>` | Write a read-only static site. |
| `vibemap pr-summary` | Markdown before and after summary. Option: `--base` (default `main`). |
| `vibemap agents list` | Show configured and detected agents. |
| `vibemap agents add <agent>` | Write rules for another agent. |
| `vibemap agents sync` | Regenerate the guide and all configured rules files. |
| `vibemap doctor` | Check environment and config. |
| `vibemap migrate` | Upgrade file schemas. Option: `--dry-run`. |
| `vibemap eject` | Remove rules and hooks. Add `--purge` to delete `.vibemap/`. |
| `vibemap schema` | Print the format guide or JSON Schema. Option: `--format md\|json`. |
| `vibemap mcp` | Run the MCP stdio server. |
| `vibemap hook <event>` | Internal hook entry: `post-edit`, `stop`, `pre-commit`, `post-commit`. |

Exit codes: 0 for success, 1 for validation or drift errors, 2 for usage
errors, 3 for environment errors, 4 for `check --strict` when warnings exist.

## Map format basics

A graph map in `.vibemap/maps/auth/login-flow.vmap.yaml` looks like this:

```yaml
schema: 1
title: Login flow
type: graph
level: feature
direction: right
summary: How a person signs in with email and password.
nodes:
  - id: login-form
    label: Login form
    kind: ui
    status: built
    refs:
      - path: src/components/LoginForm.tsx
        symbol: LoginForm
  - id: auth-api
    label: POST /api/login
    kind: api
    status: built
    refs:
      - path: src/routes/auth.ts
        symbol: loginHandler
  - id: rate-limit
    label: Rate limiter
    kind: service
    status: planned
edges:
  - from: login-form
    to: auth-api
    label: email + password
    kind: calls
  - from: auth-api
    to: rate-limit
    kind: depends
walkthrough:
  - focus: [login-form]
    text: The person types their email and password.
  - focus: [auth-api]
    text: The API checks the password and starts a session.
```

Rules of thumb:

- Real nodes need `refs` to real files. Symbols are checked when given.
- `external`, `actor`, `decision`, `note` and `custom` nodes need no refs.
- Planned nodes need no refs. Set `status: planned` and add refs when the code exists.
- Keep maps small. Limits depend on level: overview, feature and detail.
- Do not write coordinates, sizes or evidence. The tool computes them.
- Optional node style: `shape`, `color` and `icon`. Leave them out for defaults.
- Group colors use the same palette as nodes.
- Long text belongs in `notes/`, short labels belong in maps.

Full details for all fields, styles, sequence maps, ERD maps, notes, changes,
layout sidecars, phases and locks are in [docs/FORMAT.md](docs/FORMAT.md). You can
also print it with `vibemap schema --format md`.

## Files and git

What `init` creates:

```text
.vibemap/
  AGENT_GUIDE.md          rules for agents
  BOOTSTRAP_PROMPT.md     generated by vibemap bootstrap
  config.yaml             tracking mode, limits, viewer settings
  theme.yaml              colours, fonts, gap size
  phases.yaml             roadmap phases
  locks.json              human locks
  maps/                   map files, one folder per area
  layouts/                pinned positions and annotations (tool owned)
  notes/                  long explanations
  changes/                change log entries
  boards/                 boards folder
  .cache/                 scanner cache, journal, token (gitignored)
  .gitignore              ignores .cache/
```

Commit everything except `.vibemap/.cache/`. The cache holds temporary files,
including the local server token and journal entries. Map history uses git
commits plus local journal snapshots.

Check maps in CI or before a commit:

```bash
vibemap check
```

Use `vibemap check --fix` for safe repairs such as stale layout entries. Use
`vibemap check --strict` to fail on warnings too.

## Share, review and CI

- Commit `.vibemap/`. Teammates get the same maps and notes when they pull.
- Open a pull request. Run `vibemap pr-summary --base main` to add a before and
  after summary of map changes.
- `vibemap drift` lists code changed since maps were touched and files with no
  map updates.
- Run `vibemap check` in CI. It does not run project code.
- To share a read-only pack, run `vibemap export --static site` and host the
  folder anywhere. It embeds map content and has no login.
- The live viewer is a local tool. Do not expose it to the internet.

## Security and privacy

VisuCode is a local tool for one trusted user on one machine.

- The server binds `127.0.0.1` by default. `--host` is opt-in.
- Each server run makes a random token. Requests need it in a header, cookie or
  query string.
- Host and Origin checks block DNS rebinding style access.
- Server paths are limited to the project. Writes are atomic.
- The scanner records secret-like files by path and hash. It never reads `.env`,
  key or credential values into `.vibemap/`.
- The code API refuses to return secret file contents.
- There is no telemetry and no LLM call. Your data stays on disk.
- Do not paste secret values into maps, notes or descriptions.
- Locks are advisory. Any local process can edit files in `.vibemap/`.
- The static export is public by design. Host it only where you want it.

Read [docs/SECURITY.md](docs/SECURITY.md) for the full model.

## Troubleshooting

`vibemap: command not found`

Run `npm link` in the repo again, check that npm's global bin folder is on PATH,
or call `node /path/to/visu-code/dist/cli.js` instead.

`The VisuCode token is invalid`

Restart `vibemap view` and open the new URL from the terminal. Tokens are per
server session.

The browser did not open

Run `vibemap view --no-open` and copy the printed URL into your browser.

Port 4317 is busy

`view` moves to the next free port by default. Pick one with `--port 4320`.

The viewer shows old data

Click the refresh icon in the top bar. The server also watches files and sends
live updates.

A map shows a red error badge

Run `vibemap check --json` to see the issue codes and files. Common causes:
a ref path moved, a symbol name is wrong, an edge points at an unknown id, or
the map has too many nodes for its level. Run `vibemap scan` after moving code.

The map file is invalid on disk

The viewer keeps the last good version and shows a dark dot in the tree. Fix
the YAML, then refresh. `vibemap check` shows the parse error.

`npm test` fails to launch a browser

The Playwright tests use your installed Chrome. Install Chrome, or run only the
faster unit tests. The tests build their own temp project, so they do not need
your local `.vibemap` folder.

An agent edits a locked node

The edit fails with a lock error. Ask the human to unlock the node in the
viewer or with `vibemap unlock <map#node>`.

The agent guide says no agent files were found

Run `vibemap init --agents claude-code,codex,cursor,generic` again. It merges
targets and writes guarded blocks without touching the rest of your file.

The static site has no auth

That is expected. Static export is a read-only document. Keep it on a private
host if the maps contain internal details.

Still stuck

Run:

```bash
vibemap doctor
vibemap check --json
vibemap context --area <path> --budget 800
```

## FAQ

Do I need an account or the internet?

No. Everything runs on your machine. There is no cloud service and no telemetry.

Does VisuCode send my code to an LLM?

No. VisuCode has no LLM client. Your coding agent reads the digest and writes
patches. What your agent does with that context depends on your agent tool.

Which coding agents work with VisuCode?

Any tool that can run a command or read a file. Built-in rules targets are
`claude-code`, `codex`, `cursor`, `copilot`, `gemini`, `windsurf`, `aider` and
`generic`. There is also an MCP server for tools that speak MCP.

Do I have to write YAML by hand?

No. Let your agent write maps with `vibemap patch` or write them from the
bootstrap prompt. You can also edit in the viewer. Hand edits are allowed, and
`vibemap check` catches mistakes.

Why is the command called `vibemap` if the product is VisuCode?

The binary name and package name stayed `vibemap` for now. It is the command
you type. The viewer, docs and project name are VisuCode.

Is VisuCode on npm?

Not yet. The package is private. Clone the repo, build it and run `npm link`.
You can also call `dist/cli.js` directly.

How is this different from Mermaid or Excalidraw?

Mermaid and Excalidraw store the picture. VisuCode stores the picture plus
links to real code, validation, history, change notes, phases, coverage and
agent context. It can export to SVG, Mermaid, Markdown and Excalidraw when you
need a drawing for another tool.

Will the maps go stale?

Staleness is visible. `vibemap check` fails when a ref points to a missing file
or symbol. `vibemap drift` lists code changed since the map was updated. The
viewer marks maps with a blue drift dot. `vibemap suggest` and the Coverage tab
show files with no map.

Do I have to commit `.vibemap/`?

Yes, except `.vibemap/.cache/`. The map and notes are meant to live in git. The
cache is local and already ignored by `.vibemap/.gitignore`.

Can two people edit at the same time?

VisuCode is built for local single user use. Files are plain text, so git can
merge maps like any other file. Locks are advisory and help stop an agent from
overwriting a human decision, not a multi-user permission system.

Can I use VisuCode in CI?

Yes. Run `vibemap check` and `vibemap check --strict`. Use `vibemap drift` or
`vibemap pr-summary --base main` in a pull request job. `check` never runs
project code.

Can I use it on Windows, macOS and Linux?

Yes. Node.js 22 or newer is required on all three.

Where do the screenshots come from?

They come from the demo project in `fixtures/ts-web`, with two extra maps for
the sequence and ERD examples. The demo has a clean `vibemap check` run. Images
are in `docs/images/`.

Can I change how diagrams look?

Yes. Edit `.vibemap/theme.yaml` for global colours, font and gap. In the viewer
style editor, set shape, colour and icon for one node. Leave them on auto to
follow the node kind. The default layout engine is built in. A map can opt in
to the ELK engine with `layoutEngine: elk`.

What is a planned node?

A node with `status: planned` describes something that is not built yet. It
needs no code refs and draws dashed. When you build it, add refs, set
`status: built` and run `vibemap check`.

What is a lock?

A lock marks a node that a human owns. The viewer locks nodes when you edit
them. An agent patch that changes a locked node fails. Unlock from the
inspector or with `vibemap unlock <map#node>`.

What is a phase?

A phase groups planned work with a goal and status. Nodes can point to a phase.
Finishing a phase records a snapshot you can compare later. The Phases tab can
filter the canvas by phase.

Why does `check` show warnings?

Warnings point at readable improvements, such as too many labelled edges, too
many nodes for a level or a stale layout entry. Errors block. Warnings are
meant to be read and fixed or accepted on purpose. Use `--strict` to make
warnings fail.

Does VisuCode replace my README or docs?

No. Maps are short and point at code. Put long decisions in `.vibemap/notes/`
or your normal docs. Keep the README for people who are new to the project.

What happens to `.env` files?

The scanner records their path and hash, not their values. The code viewer
refuses to show secret file contents. Never write secrets into maps or notes.

How do I remove VisuCode from a project?

Run `vibemap eject` to remove agent rules and hooks. It keeps `.vibemap/`. Run
`vibemap eject --purge` to delete `.vibemap/` too. This is destructive.

Where can I find the full file format?

Read [docs/FORMAT.md](docs/FORMAT.md) or run `vibemap schema --format md`. For
machine use, run `vibemap schema --format json`.

## Development and tests

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev:web
```

- `npm run dev:web` runs the Vite viewer against a running local server.
- `npm run build` writes the CLI to `dist/cli.js` and the viewer to `dist/web`.
- `npm run check` runs typecheck and tests.
- The test suite uses Vitest. The Playwright tests launch your installed Chrome
  and create their own temp project.

Repo layout:

- `src/core`: schemas, paths, YAML ops, validation, scanner, layout, render, history.
- `src/server`: local HTTP and WebSocket server with auth.
- `src/cli`: thin hook entry and Commander CLI.
- `src/agent-kit`: agent guide, rules, hooks and MCP server.
- `viewer`: React and Vite viewer with an SVG canvas.
- `test`: unit, layout, viewer and export tests.
- `fixtures/ts-web`: demo project used in this guide.
- `docs/images`: all images used by README and this guide.

Assets in `docs/images/`:

- [banner.png](docs/images/banner.png): README banner.
- [logo.png](docs/images/logo.png) and [logo.svg](docs/images/logo.svg): VisuCode logo.
- `viewer-*.png`: viewer screenshots used in this guide.

## License

MIT. See [LICENSE](LICENSE).

[Back to README](README.md)
