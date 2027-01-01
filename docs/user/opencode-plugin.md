# OpenCode desktop plugin

The plugin shows, in the OpenCode desktop app, how many Threadwrangler threads need you. It adds a
pill above the session composer, such as `2 need you`. Pick a thread from the pill to open it, or
type `/threads` to open the viewer's home page in a side tab.

The pill is hidden when no thread needs you.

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

## If the pill does not show

1. Check that the viewer answers at the `url` (see Before you start).
2. Check the spelling of `url` and that it starts with `http://` or `https://`.
3. Check that a thread needs you. A snoozed or archived thread does not count.

`/threads` says when the plugin cannot reach the viewer or the `url` is invalid.
