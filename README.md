![VisuCode banner](docs/images/banner.png)

# VisuCode

VisuCode keeps a visual map of your codebase inside your repo, next to the
code. You open the maps in a local viewer. Your coding agent reads and updates
the same maps through a CLI or MCP. No account, no cloud, no telemetry.

## The problem

AI coding agents are fast, but they start every session with no memory of your
architecture. They open random files and guess how the pieces fit. You can
write architecture docs, but they live in another tool and go stale after the
next refactor.

A few things make this worse:

- A diff shows lines that changed, not which part of the system moved.
- A diagram in a chat or a screenshot cannot be checked against the code.
- Nothing tells you which files have no map at all.
- An agent can quietly rewrite a design decision that a human owns.

## How VisuCode solves it

VisuCode puts the map in the repo as plain YAML and Markdown files. The files
sit in `.vibemap/`, so they travel with the code, go through code review and
live in git history.

- Every real node points to a file and symbol in your code. `vibemap check`
  checks those links against the scanner, so a moved file or deleted symbol
  fails the check.
- An agent gets a short context digest for the area it is editing, not the
  whole map. It sends small patch operations, runs the check, and records a
  change entry with why, how and what to watch out for.
- A human can open the local viewer to read the maps, edit labels and notes,
  pin nodes, view diffs, browse history and see coverage gaps.
- Locks mark nodes that a human owns. An agent edit to a locked node fails.
- The layout engine places nodes for you. Nobody writes coordinates by hand.

## Features

- Maps in YAML: graph, sequence, ERD and Mermaid sources.
- Evidence refs to real files and symbols, checked by the CLI.
- Local viewer with view and edit modes.
- Node styles: shape, colour and icon. The viewer has a style editor.
- Walkthrough steps for user facing flows.
- Change log with what changed, why, how it works and watch out sections.
- Visual diff between a change and the current map.
- Timeline from git commits and local journal snapshots.
- Phases with progress, snapshots and a canvas filter.
- Notes for long decisions, linked to maps and nodes.
- Coverage report and mapping suggestions with copyable agent prompts.
- Agent rules for common coding tools, Claude Code hooks and an MCP server.
- Exports to SVG, PNG, Mermaid, Markdown, Excalidraw and a static site.
- Local server with a per-session token and no network calls.

## Screenshots

![VisuCode viewer showing a graph map with the inspector open](docs/images/viewer-overview.png)

The overview map with the node inspector and evidence counts.

![Edit mode with the node style editor](docs/images/viewer-edit.png)

Edit mode. Change labels, status, refs and the look of a node.

![Change log with a visual diff](docs/images/viewer-changes.png)

The change log. Each entry explains why the map changed.

![Visual diff between a past change and the current map](docs/images/viewer-diff.png)

A visual diff marks added, removed and modified nodes.

## Requirements

- Node.js 22 or newer.
- Windows, macOS or Linux.
- Git is optional. Timeline, diff and PR summaries use git when it exists.
- A local Chrome install is needed for the browser tests.

## Install

The package is not published to npm, so install it from the repo. The command
keeps the name `vibemap`.

```bash
git clone https://github.com/TheDeductor/visu-code.git
cd visu-code
npm install
npm run build
npm link
vibemap --version
```

If you do not want to run `npm link`, call the build output directly:

```bash
node /path/to/visu-code/dist/cli.js --version
```

Every command in this README works either way.

## Try the demo

The repo includes a small demo project at `fixtures/ts-web`.

```bash
vibemap --root fixtures/ts-web check
vibemap --root fixtures/ts-web context --area auth
vibemap --root fixtures/ts-web view
```

`view` prints a local URL with a one-session token and opens your browser.
Press `Ctrl+C` to stop it.

## Add VisuCode to your project

Run these steps inside your project folder.

```bash
cd /path/to/your-project

# 1. Create .vibemap/, the agent guide and optional rules files.
vibemap init --agents claude-code,codex,cursor,generic

# 2. Scan the code. init already does this, but you can scan again later.
vibemap scan

# 3. Write a ready-to-paste mapping prompt for your agent.
vibemap bootstrap

# 4. Open the viewer.
vibemap view
```

`vibemap bootstrap` writes `.vibemap/BOOTSTRAP_PROMPT.md`. Paste that prompt
into your agent. The agent creates the overview map, feature maps and notes,
then runs `vibemap check`.

The next time you open the viewer, it shows a short tour.

![Welcome tour in the viewer](docs/images/viewer-tour.png)

## Daily loop with an agent

1. The agent runs `vibemap context --area <path>` to read a compact digest.
2. It changes code and patches the affected maps with `vibemap patch`.
3. It runs `vibemap check` and fixes every error.
4. It records the work:

```bash
vibemap change add \
  --title "Add login rate limiting" \
  --why "Repeated password attempts were unlimited." \
  --maps auth/login-flow \
  --how "Runs the limiter before the session is created." \
  --watch-out "Limits are per IP for now." \
  --type feature
```

5. You review the change in the viewer, seal it with the commit and push.

## What you can access

### Viewer tabs

- Maps: your tree of maps, canvas, node inspector and edit tools.
- Changes: change entries with a visual diff and a link to the map.
- Timeline: git commits and local snapshots for the open map.
- Phases: roadmap cards with progress, start, finish and snapshot actions.
- Notes: long decisions rendered next to the map, with editable Markdown.
- Coverage: mapped files, unmapped files and gaps worth mapping.

Full viewer details with screenshots are in [GUIDE.md](GUIDE.md).

### Common commands

| Command | What it does |
| --- | --- |
| `vibemap init` | Create `.vibemap/`, agent guide and agent rules |
| `vibemap bootstrap` | Write a mapping prompt for an agent |
| `vibemap scan` | Index routes, models, env names, deps and symbols |
| `vibemap context` | Short map digest for an area or map |
| `vibemap view` | Start the local viewer and live server |
| `vibemap check` | Validate maps, refs, layout, locks and drift |
| `vibemap drift` | Show code changed since the map was touched |
| `vibemap suggest` | Suggest gaps worth mapping |
| `vibemap patch` | Apply checked, atomic map edits |
| `vibemap map new` | Create a valid map skeleton |
| `vibemap inspect` | Layout and geometry report for a map |
| `vibemap change` | Add, list, show and seal change entries |
| `vibemap phase` | Add, start and finish roadmap phases |
| `vibemap lock` / `unlock` | Protect a node from agent edits |
| `vibemap render` | Export one map to SVG, PNG, Mermaid, Markdown or Excalidraw |
| `vibemap export` | Write a read-only static site of all maps |
| `vibemap pr-summary` | Markdown summary of map changes for a pull request |
| `vibemap hook` | Hook entry points for post-edit, stop and commits |
| `vibemap mcp` | Run the MCP stdio server |
| `vibemap agents` | List, add and sync rules files for agents |
| `vibemap doctor` | Check the environment and config |
| `vibemap migrate` / `eject` | Upgrade files or remove agent rules |

Run `vibemap <command> --help` for options. Global flags are `--root <dir>`,
`--json` and `--yes`.

### Files in `.vibemap/`

- `maps/**/*.vmap.yaml`: maps.
- `notes/*.md`: long explanations.
- `changes/*.md`: change entries.
- `layouts/**/*.layout.json`: pinned positions, notes and viewport. The tool owns this.
- `locks.json`: nodes owned by a human.
- `phases.yaml`: roadmap phases.
- `config.yaml`, `theme.yaml`: project settings and diagram look.
- `AGENT_GUIDE.md`, `BOOTSTRAP_PROMPT.md`: instructions for agents.
- `.cache/`: scanner cache, journal and server token. This folder is gitignored.

Commit everything except `.cache/`.

### Agent integration

- Rules blocks: `vibemap init --agents claude-code,codex,cursor,gemini,windsurf,aider,generic,copilot`.
- Claude Code hooks: installed by `init --agents claude-code`. Use `--no-hooks` to skip them.
- MCP: register `vibemap --root /path/to/project mcp` as a stdio server.
- Bootstrap prompt: `vibemap bootstrap --stdout` prints it to the terminal.

### Documentation links

- [Full usage guide with screenshots](GUIDE.md)
- [Map and file format](docs/FORMAT.md)
- [Security model](docs/SECURITY.md)
- [Agent integration notes](docs/AGENTS.md)
- [Changelog](CHANGELOG.md)
- [License](LICENSE)
- [Repository](https://github.com/TheDeductor/visu-code)
- [Issues](https://github.com/TheDeductor/visu-code/issues)

## Development

```bash
npm run typecheck
npm test
npm run build
npm run dev:web
```

`npm run check` runs the typecheck and the test suite. The Playwright tests
build their own temp project and use your installed Chrome.

## Status

VisuCode is a working pre-1.0 project. The core, viewer and agent tools work,
but treat every generated map as reviewable evidence, not as the final word.

## License

MIT. See [LICENSE](LICENSE).
