# OpenCode plugin

A desktop GUI plugin for the OpenCode app. It shows how many threads need you as a composer pill
above the session composer. It also opens the Threadwrangler viewer in a side tab with `/threads`.
It draws no threads of its own; the viewer does.

Install and configure it: [docs/user/opencode-plugin.md](../../docs/user/opencode-plugin.md).

## What it registers

- Composer pill `need-you`: hidden at zero, otherwise `N need you`. Its menu lists the threads that
  need you, then `Open all threads`.
- Command `threadwrangler.threads`, slash `/threads`: opens the viewer's home page.

## What it reads

- `GET <url>/api/home` every 30 seconds per window, and once at start. A thread needs the user when
  it is not finished and is blocked or waits on the user's turn. The rule is copied from
  `needsYou` in `packages/contract/src/types.ts`, because the host cannot import files outside this
  folder. `test/contract-parity.test.ts` fails if the copy drifts; the server is the source of truth.

## Layout

- `plugin.toml`: the manifest the OpenCode host reads. Its folder is the plugin root, so link this
  folder (not the repo root) into the host's plugins directory.
- `src/gui/index.ts`: the window half. It wires host services only.
- `src/shared/`: pure logic (URLs, the rule, the pill model, the read). Tests cover it in `test/`.

The host types (`opencode.d.ts`) are not in an npm package, so the host calls are typed by hand in
`src/gui/index.ts`.

## Check

From the repo root: `pnpm install --frozen-lockfile`, then `pnpm --filter @threadwrangler/opencode typecheck`
and `pnpm --filter @threadwrangler/opencode test`. CI runs both with the rest of `mise run ci`.
The plugin has no build step: the host loads its TypeScript entry directly.
