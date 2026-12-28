---
name: inbox
title: Starting chats from new messages
description: "Setting up a machine so a new message in Threadwrangler starts a chat on it. Load it when the user asks to send messages to this machine."
group: Run a thread
tasks: "listen for new messages"
---

## Rules

The user can send a new message to a named machine from Home. Set that up only when they ask: create one automation on that machine that listens to the `inbox` event under a name of its own, for example the host name. The name then shows in the recipient picker. Do not reuse a name on another machine, or both start a chat.

In OpenCode, run this once, from a chat that stays (the automation pauses if it is deleted), with this server's name for `<server>` and the machine's name for `<name>`:

```js
const code = `
const { request, title, prompt } = input.event.data
const chats = input.state?.chats ?? {}
if (chats[request]) {
  try {
    await tools.opencode.session.prompt({ sessionID: chats[request], text: "This message still has no thread.\\n\\n" + prompt })
    return
  } catch {}
}
const made = await tools.opencode.session.create({ title, prompt })
return { state: { chats: Object.fromEntries([...Object.entries(chats), [request, made.sessionID]].slice(-50)) } }
`
await tools.automation.create({
  name: "Threadwrangler inbox",
  trigger: { type: "event", server: "<server>", event: "inbox", args: { name: "<name>" } },
  action: { type: "code", code },
})
```

A message waits while the machine is offline. Until its chat calls `create_thread` with the request id it is delivered again, and the code prompts the same chat instead of starting another.
