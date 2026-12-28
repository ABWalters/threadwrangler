---

name: listen-steps
title: How to subscribe to answers
description: "How to subscribe to the answers event in OpenCode and Claude Code. Load it when you create a thread or set up listening."
---

## Text

Subscribe once per chat; it covers all your threads. Give the chat's title as name: the user picks it by that name to send a new message.

- OpenCode: create an automation with an event trigger that targets this session, for example tools.automation.create({ name: "Threadwrangler", trigger: { type: "event", server: "<this server's name>", event: "{{event}}", args: <args> }, action: { type: "prompt", prompt: "Threadwrangler: if the event data has a kind (nudge or request), do what its text says. Else call get_responses with that thread, act on the answers, then replace the block and call resolve_comments." } }). The prompt wakes this session with the event.
- Claude Code (v2.1.345 or later, started with CLAUDE_CODE_EXPERIMENTAL_MCP_EVENTS=1, Code Mode off): call McpEvents with this server, event "{{event}}" and the arguments. It has no session id, so it subscribes per thread. The user approves each subscription once. Claude Code stops waking you after 20 events with no message from the user.

## Subscribed

This chat already listens: the subscription covers this thread. Do nothing.

## Why

The user's answers reach you as this event, with ids only. Read them with get_responses. Without a subscription they wait on the page.
