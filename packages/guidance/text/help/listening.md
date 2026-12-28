---

name: listening
title: Hearing the user's answers
description: "Subscribing to the answers event once per chat, and which session gets a batch. Load it when you create a thread or set up listening."
group: Run a thread
tasks: "subscribe to answers"
---

## Rules

The server does not call into your session. You subscribe to its `answers` event; it tells you a batch of answers is ready, with `thread`, `batch` and `count`. It carries ids only: read the answers with `get_responses`.

Subscribe once per chat, after your first `create_thread` or when you take up a thread. The subscription is `{ session, name }`, with this chat's title as `name`, and covers every thread you own or are working on. Without a session id it is `{ thread }`, one per thread. `create_thread` returns the arguments to use.

{{listenSteps}}

A batch goes to exactly one subscriber, after the hold: the session working on the thread (it called the server in the last 15 minutes) if it subscribed, else the thread's owner if it did, else the thread's own `{ thread }` subscriber, else the session that last worked on it. The choice then stays. With no subscriber the batch waits and the page says "no agent listening". A subscription whose session ends hands its unread batches on. Keep the subscription when you finish a thread: a reply from the user reopens it (state active, your turn).

A subscription with a `name` also puts the chat in the user's recipient picker. A new message from Home arrives as this event with `kind: "request"` and a `text`: create the thread it asks for, passing `request`. It is sent again until you do, and waits while this chat is offline. Do not create a second automation.
