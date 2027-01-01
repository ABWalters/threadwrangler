# OpenCode desktop plugin

The plugin shows, in the OpenCode desktop app, which Threadwrangler threads need you. It has three
parts:

- A pill above the session composer, such as `2 need you`. It counts the threads that belong to the
  chat you are in. It is hidden when none of them need you.
- A `Waiting on you` section in the sidebar, listing every thread that needs you, in any chat. It
  shows only in the sidebar layout (Settings › Preferences › General › Sidebar), and only when a
  thread needs you.
- A side view on the right of the window, with the viewer in it. It is closed when OpenCode starts.
  Open it with `/threads-side`, or from the pill's menu with `Show side view`.

Pick a thread from the pill or the sidebar to open it. With the side view open, the click moves the
side view to that thread. Otherwise it opens in a side tab. Type `/threads` to open the viewer's home
page in a side tab.

## Before you start

- Run Threadwrangler. From this repo, `pnpm start` serves the viewer at `http://127.0.0.1:8780`.
- Check the viewer answers: open `http://127.0.0.1:8780/api/home` in a browser. You should see
  JSON with a `home` list.

## Install

1. Link the plugin folder into the desktop app's plugins folder. From the repo root:

   ```sh
   mkdir -p ~/.local/share/rune-opencode/plugins
   ln -s "$PWD/apps/opencode" ~/.local/share/rune-opencode/plugins/threadwrangler
   ```

   On Linux, the folder is `~/.local/share/rune-opencode/plugins`, or `$XDG_DATA_HOME/rune-opencode/plugins`
   when `XDG_DATA_HOME` is set. Use the same name, `threadwrangler`, for the link.

2. Open the desktop app's plugin list (Settings › Extensions › Plugins). Find Threadwrangler and
   choose Reload.

3. Answer "Enable plugin Threadwrangler?" with yes. The prompt lists the two things the plugin
   uses: network access, to read the home page, and embeds, for the side tab. "Not now" asks
   again on the next launch.

## Options

Set options in `opencode.json`, under `pluginOptions`:

```json
{
  "pluginOptions": {
    "threadwrangler": { "url": "https://threadwrangler.example.test", "token": "optional" }
  }
}
```

- `url`: the viewer's address. Only `http` and `https` are accepted. Leave it out to use the local
  server, `http://127.0.0.1:8780`. Use the origin of the server that runs `/mcp`, as it also
  serves the viewer.
- `token` (optional): a bearer token for a hosted viewer. A local server needs none. Keep the token
  out of git and out of shared files.

The side view needs an `https` address, or a local `http` address (`127.0.0.1`, `localhost` or
`[::1]`). It is not available with a `token`, because the side view cannot send one. It also has
none of your browser's cookies, so a viewer that signs in with a cookie will not be signed in there.
In those cases the side view shows a message, and `/threads` still opens the viewer in a side tab.

## If the pill does not show

1. Check that the viewer answers at the `url` (see Before you start).
2. Check the spelling of `url` and that it starts with `http://` or `https://`.
3. Check that a thread needs you. A snoozed or archived thread does not count.

`/threads` says when the plugin cannot reach the viewer or the `url` is invalid.
