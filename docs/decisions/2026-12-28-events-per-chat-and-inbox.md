# One subscription per chat, and new messages as an event

2026-12-28

## Decision

- A chat subscribes to `answers` once, with its session id, and hears all its threads. A client
  with no session id subscribes per thread.
- A second event, `inbox`, carries new messages to a machine that listens under a name. Its
  automation starts a chat, which claims the message with `create_thread`.
- The cursor of both events is a delivery number that only goes up.
- An `inbox` message is given out again, with a new cursor and event id, until its thread exists.

## Why

- One automation per chat is less setup and fewer subscriptions than one per thread.
- MCP events reach a machine through the connection it opened, so a hosted server can start work on
  a machine it cannot call. No OpenCode plugin is needed.
- OpenCode moves its cursor past an event even when the automation failed, so the server, not the
  client, decides when a message is handled.

## Alternatives

- An OpenCode plugin that polls the server: more to install and keep in step.
- A subscription per thread: every new thread costs the agent a setup step.
- Waking machines from the server: a hosted server cannot reach them.

## Trade-off

- The listener must remember which chat it started for a message, or a redelivery would start a
  second one.
- Two machines that listen under one name each start a chat.
