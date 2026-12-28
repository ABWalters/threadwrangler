# One subscription per chat, which also takes new messages

2026-12-28

## Decision

- A chat subscribes to `answers` once, with its session id, and hears all its threads. A client
  with no session id subscribes per thread.
- The subscription also gives the chat's title. That lists the chat in the user's recipient picker.
- A new message goes only to an existing chat. A listening chat is sent it on the same
  subscription; a local chat that does not listen is woken directly.
- Messages and answers share one cursor, a delivery number that only goes up.
- A message sent on a subscription is sent again, with a new cursor and event id, until its thread
  exists.

## Why

- One automation per chat is less setup and fewer subscriptions than one per thread.
- MCP events reach a chat through the connection it opened, so a hosted server can reach a chat it
  cannot call. No OpenCode plugin and no extra automation are needed.
- OpenCode moves its cursor past an event even when the automation failed, so the server, not the
  client, decides when a message is handled.

## Alternatives

- Named machines that start a new chat for a message: a second automation, and a listener that must
  remember which chat it started.
- An OpenCode plugin that polls the server: more to install and keep in step.
- Waking chats from the server only: a hosted server cannot reach them.

## Trade-off

- A hosted server can only send to a chat that has subscribed, not start a new one.
- The title is the one the chat gave when it subscribed; a later rename does not show.
- A chat that stops listening stays in the picker, as offline, for 30 days.
