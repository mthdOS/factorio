# Up.computer

Up.computer is a GUI for coding agents built on upstream T3 Code (`pingdotgg/t3code`, git remote `upstream`). A Node WebSocket server wraps provider CLIs and agents (Codex, Claude Code, Cursor, Grok, OpenCode, Pi, Antigravity, Kiro, fx) and serves the web and desktop clients. On top of upstream it adds tasks and task agents, bots, the planner, computer use, UpComputer Connect (our own relay deployment) and its own onboarding, look and telemetry.

## Repository rules

We no longer sync from upstream T3 Code.

- `kernel/` runs and grades the agent loop. The loop rejects any change under it.
- Internal names stay upstream's: the `@t3tools/*` package scope, `T3CODE_*` variables, the `t3` MCP server and protocol names. Only what users see says Up.computer.

What we keep from upstream: performance without compromise (no needless websocket payloads, GPU-spiking animations or slow lists), remote readiness (local network, Tailscale, UpComputer Connect), and features that work on web and desktop. The iPhone app (`apps/mobile`, upstream's Expo app with our identity) is in the workspace, so CI checks it too.

## Principles

From upstream's maintainer, and ours too: I like ambitious ideas, simple systems, and software that feels obvious. Do not preserve complexity just because it already exists. Do not introduce machinery because it looks architecturally impressive. Understand the real constraint, then fight for the smallest model that makes the correct behavior unsurprising.

Channel both "measure twice, cut once" and "yagni". Fight scope creep. Try to honor the dev's intent in both a minimal and realistic fashion.

The rest of this document is meant to help you navigate the codebase and make changes effectively. Think of these instructions less as "hard rules", more as "good defaults". The developer's preferences should be able to override anything here.

Of note: most contributions come from Up.computer itself, often controlled remotely. Be careful about accessing data, killing dev servers, and anything else that may damage the Up.computer instance the developer is using.

## Terminology

We need to be on the same page with terminology. When communicating, use this language:

- **you** means the agent reading this file and changing Up.computer.
- **we, us, and maintainers** mean the people building Up.computer. These are who you are talking to now.
- **user** means the person using Up.computer to direct coding agents.
- **agent** means the coding agent a user runs inside Up.computer. Depending on context, that may also include you.
- **provider** means the agent runtime or harness Up.computer talks to, such as Codex, Claude, Cursor, or OpenCode.
- **client** means the web, desktop, or mobile UI.
- **environment** means one running T3 server and the machine, filesystem, provider credentials, and state it owns.
- **project** means an environment-local workspace record rooted at a directory.
- **thread** means the durable conversation and work history for a project.
- **turn** means one user-to-agent cycle, including follow-up work such as checkpointing.
- **home** means the base data directory, `~/.upcomputer` (`T3CODE_HOME` overrides it). Runtime state normally lives below its userdata directory.

## The three ways to hurt yourself

1. **Killing by pattern.** Never `pkill -f`, `pgrep | kill`, or `kill` a PID you found by matching a name, path, or worktree string. Your own agent process has this worktree's path in its argv, and this machine runs several other dev servers at once. Kill only a PID you captured at spawn, or the owner of your port from `ss -H -ltnp` after confirming `/proc/<pid>/cwd` is your worktree.
2. **Touching the live install.** `~/.upcomputer/userdata` is the developer's real Up.computer database, in use while you work (`~/.upcomputer-local-test` and `~/.upcomputer-demo` belong to test builds). Never start a server against it, never open it read-write, never clean it up, and do not copy from it unless the developer asks.
3. **Baking in origins.** Never set `VITE_HTTP_URL` or `VITE_WS_URL` for dev. Dev is single-origin and Vite proxies `/api`, `/ws`, `/oauth`, and `/.well-known`. Setting them bakes localhost into the bundle and silently breaks every remote browser.

## Hit every surface

The most common defect in this repo is a change that works on the path you tested and is missing everywhere else. Before calling any feature or fix done, walk this list and fill in the PR's **Surfaces** section (the `Surface Parity` review check reads it):

- **Entry points.** Chat view, Settings, command palette, and keybindings. Fixing one is not fixing the feature.
- **Clients.** Web and desktop (wraps web, adds Electron shell/IPC). `apps/mobile` is upstream's React Native app with our iOS identity, and the mobile client we ship.
- **Shared logic.** Non-rendering logic goes in `packages/client`, never a new copy in an app, even if only one client uses it today. Before fixing such logic in one app, search the other apps and `client` for a copy and fix every copy, or replace them with the shared version.
- **Providers.** Every provider adapter needs a decision, even if the decision is "not supported here".
- **Agents.** Capabilities a user triggers are service methods reachable by MCP tools and scheduled tasks, not inline handler code. A new field on a user command reaches the matching MCP tool's input too.
- **Contracts.** Wire changes go in `packages/contracts` so server, web, mobile, and desktop follow.
- **Reverse states.** Every way in needs a way out and a way to see it (snooze/unsnooze, close/reopen). A one-way door is a bug.
- **Connection modes.** Local, remote/relay, and tunnel; multi-device and multi-environment.
- **Languages.** Translate user-facing copy in `apps/{web,mobile}/src/i18n/translations` (`vp run i18n:generate` / `vp run i18n:check`).
- **Docs.** Check whether the change makes existing guidance inaccurate. Follow [Documentation](#documentation).

## Dev servers and test data

- `vp i` installs. Worktrees get this from the t3.json setup script; if module resolution looks broken, it probably did not run.
- Setup runs in the background. While `.t3/setup-running` names a live PID, wait for it and do not run `vp i`. It ends with `.t3/setup-done` or `.t3/setup-failed` (with the error tail). With no marker at all, setup never ran here, so run `vp i` yourself.
- `vp run dev` starts server and web. In a worktree, state defaults to that worktree's gitignored `.upcomputer`, which deliberately outranks an ambient `T3CODE_HOME` so you cannot land on shared state by accident. An explicit `--home-dir` still wins. A plain `git clone` is not a worktree: it shares `~/.upcomputer/dev` with the main checkout and is not seeded. To isolate one, run `vp run migrate-dev-db --base-dir <clone>/.upcomputer`, then `vp run dev --home-dir <clone>/.upcomputer`.
- Ports derive from the worktree path and are stable across restarts, but read the real ones from the `[dev-runner]` line since occupied ports shift.
- Sharing over the tailnet is three steps: run `vp run dev --share` in the background, wait for the `pairingUrl:` line in its output, then give that full URL to an unpaired browser. Do not wire up `tailscale serve` by hand, open the URL yourself, or consume the user's pairing link. A browser with the reusable dev cookie can use the bare origin. If a normal one-time token was consumed, mint a fresh one with `node apps/server/src/bin.ts pair`. It carries standard scopes, while the startup URL carries admin scopes needed for Connections settings.
- To reuse web dev auth across worktrees, configure one fixed `T3CODE_DEV_AUTH_TOKEN` in the main checkout's gitignored `.env`. The `t3.json` setup links that file into worktrees. Never commit or publish the token or a startup URL.
- Stop what you started, by the PID you tracked. See rule 1. `vp` does not pass SIGTERM on, so signalling the `vp run dev` PID alone leaves Vite and the server running. Stop the background task with your harness's own stop, which ends the whole tree.
- Run dev servers, Metro, and builds from your own shell so they end with your session. Do not detach them with `systemd-run`, `nohup`, `setsid`, or `tmux` unless the user asks for one that outlives the session. Detached servers ran for weeks and filled RAM and swap. The dev runner stops itself above `--memory-limit-gb` (half of RAM, at most 16 GiB) on Linux.
- Need a second checkout? `git worktree add` it next to this worktree, not in `/tmp`. Remove it when done.

## Test data

The dev runner seeds a worktree's empty database from upstream's `~/.t3/userdata`, which an Up.computer machine does not have, so dev starts empty; pass `--no-seed` (or `T3CODE_DEV_SEED=0`) to say so. For realistic data, build it in your own home with `--home-dir`, or ask the developer for a copy. Never point a dev server at `~/.upcomputer`.

## Verifying

- Before you push, run `vp run check:changed`. **Do not run repo-wide checks** (`vp run -r test`) unless asked. CI owns the full suite.
- Iterate with `vp test run <files>` (add `-t "<name>"` for large files) and `vp run check <paths>` (format, lint, type errors and the Effect rules in one pass; without paths it checks the whole workspace in about a minute). Plain `vp lint` and `vp check` fail with an unknown `effecttsgo` plugin: only this script loads the Effect build of Oxlint. Run `node -e` snippets from the owning package (`effect` does not resolve from repo root).
- Proof of a fix is not automatically a permanent test: commit a new test only when it clears the keep bar (zero new tests is valid, and almost never add a new standalone test file for a single bug fix). For draining async work (no sleeps/polling), web browser tests (`await using screen = await render(...)`), and real-app scenarios (`vp run scenarios:prove`).
- Give user-visible frontend changes one integrated pass in a real client: `test-t3-app` for web, `test-t3-mobile` for mobile (primary agent only; subagents do not launch dev servers). Inspect the rendered result and walk the flow as a user using the feature (layout, visual hierarchy, ergonomics), and fix anything rough until you are satisfied before handing back. Use the free `Replay (dev)` provider unless the change depends on a real provider (then pick its cheapest model, e.g. Haiku or Luna). On mobile, run `vp run mobile:install <ios|android> [device-id]` before Metro rather than rebuilding from scratch.

## Pull requests

- Never make a PR unless the developer explicitly asks you to do so.
- `origin` is not always GitHub. Check `git remote get-url origin` before your first forge command and use that forge's CLI and skill.
- Conventional commit titles, plain language: `fix(web): new threads no longer spike CPU`.
- Body: the problem in a sentence or two, then how you fixed it. In Verification, list your proof (including ephemeral repro output or captures); `Tests kept: none` is normal when a fix does not clear the keep bar. End with the model and harness that did the work.
- UI changes need before/after images; motion or timing needs a short video. Upload PR evidence to GitHub; never commit PR-only screenshots or assets.
- One request is one PR. Split only when asked. Outside contributions follow [CONTRIBUTING.md](CONTRIBUTING.md#one-problem).
- When babysitting: call `watch_pull_request` and end your turn. Do not poll or sleep. Verify each bot finding against the source, fix real ones, dismiss false positives with a written reason. Stay quiet when nothing is new; stop when bots are green on the latest commit.

## Documentation

- `docs/user/` helps users accomplish tasks, and the apps link to it. Give each major feature a concise section: what it does, how to start, and anything unintuitive.
- Keep user docs in the shipped product's voice, without implementation details or contributor tooling. A UI tweak does not need a documentation entry.
- A local reason the code can't show goes in a short nearby code comment.
- No em dashes in UI copy, docs or commit messages; use a period, comma or colon.

## Plans and work artifacts

- Do not commit implementation plans, research notes, or agent scratch files (keep temporary material outside the worktree).
- Track active maintainer work in its GitHub issue or project item; external proposals belong in Ideas discussions. A merged PR is the implementation record.

## Where code lives

- `kernel/runner` - the agent loop. `kernel/sandbox`, `kernel/models`, `kernel/evals` - boxes, model serving and checks. Agents may not change anything under `kernel/`.
- `apps/server` - WebSocket, event-sourced orchestration (`Orchestrator` → `EventSink` → `EffectWorker`), providers, checkpointing. It is being replaced.
- `apps/web` - React/Vite UI. `apps/desktop` wraps it. `apps/mobile` is the React Native app.
- `packages/memory`, `packages/harness` - the agent's memory interface and its prompts.
- `packages/tasks-*` - tasks, task agents, bots and the planner. `packages/computer-use-*` - computer use. `infra/relay` - UpComputer Connect.
- `packages/contracts` - Effect/Schema wire contracts plus small derived helpers. No heavy runtime logic.
- `packages/shared` - shared runtime utils, subpath exports, no barrel.
- `packages/client` - client connection and domain state shared by web and mobile.

## Taste

- Complexity belongs at the adapter boundary. Orchestration stays pure, UI stays dumb.
- Client mutations use `createEnvironmentRpcCommand`, declare protected methods in `CLIENT_GUARDED_RPC_SCOPES`, and gate UI with `permissionAtom` (server stays authoritative). Keep raw RPC clients inside `rpc/`.
- Server features are Effect services using `Effect.fn("Service.operation")` with thin transport handlers.
- `apps/web/src/components/ui` exports own their look (`shadcn/no-restyle` enforces this).
- Files and folders are kebab-case with at most two words; dotted suffixes (`.test`, `.logic`) do not count. A shared first word becomes a folder and leaves the names (`provider/codex/audio.ts`), with `index.ts` as its main module. A folder holds at least two modules; otherwise the file stays in its parent. Names that are data or that a tool owns (routes, migrations, native modules) keep theirs.
- Inferred types over annotations. `any` is the enemy.
- Default to no comment. Write one only for a constraint, external quirk, or invariant the code can't show (1–4 lines max; `t3code/no-low-value-comments` enforces this).
- React effects are only for synchronizing with external systems. Derive in render and act in handlers; any remaining effect states its reason via `// oxlint-disable-next-line t3code/no-unreasoned-state-sync -- <why>`.
- No continuously repainting animations; they peg the GPU on high-refresh displays.
- Security matters, but do not over-index on dev-mode or maintainer-only features. Read [SECURITY.md](SECURITY.md) before auditing or triaging reports.
- If a rule here fights the task in front of you, say so loudly and get a human sign-off before breaking it.
