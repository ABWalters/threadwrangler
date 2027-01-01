# OpenCode plugin

A desktop GUI plugin for the OpenCode app. It shows the threads that need you in three places, and
opens the Threadwrangler viewer beside the window. It draws no threads of its own; the viewer does.

Install and configure it: [docs/user/opencode-plugin.md](../../docs/user/opencode-plugin.md).

## What it registers

- Composer pill `need-you`: counts only the threads that need you and belong to the session's main
  chat (`thread.owner`). Hidden at zero. Its menu lists those threads, then `Open all threads`, then
  `Show side view` or `Hide side view`. A subagent's session counts its parent chat's threads.
- Sidebar section `waiting` (`sidebar.section`): `Waiting on you`, one row per thread that needs
  you, in any session. Nothing is drawn when no thread waits. It shows only in the sidebar layout.
- Side view `side-view` (`window.right`): the viewer in an embed, closed by default. It is opened
  and closed by command or the pill row, and is not saved, so each window starts closed.
- Command `threadwrangler.threads`, slash `/threads`: opens the viewer's home page in a side tab.
- Command `threadwrangler.side`, slash `/threads-side`: shows or hides the side view.

Pill and sidebar clicks open the thread in a side tab. While the side view is open, they move it to
that thread instead.

## Side view limits

The host's embed accepts only `https:` and loopback `http:` (`127.0.0.1`, `localhost`, `[::1]`)
addresses. It also keeps no cookies from the browser. So the side view is refused, with a message,
when the `url` is another `http:` address, or when a `token` is set (an embed cannot send it).

## What it reads

- `GET <url>/api/home` every 30 seconds per window, and once at start. A thread needs the user when
  it is not finished and is blocked or waits on the user's turn. The rule is copied from
  `needsYou` in `packages/contract/src/types.ts`, because the host cannot import files outside this
  folder. `test/contract-parity.test.ts` fails if the copy drifts; the server is the source of truth.
- The pill reads the session's parent id from the host (`Sessions.Get`) and redraws with the session,
  without waiting for the next poll.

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
