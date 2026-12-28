---

name: answers-event
title: The answers event
description: "The answers event: the fields that say a batch of answers is ready. Load it when you handle that event."
---

## Arguments

### session

Your own session id, when you have one. One subscription then covers all your threads.

### thread

Only when you have no session id: the thread whose answers you want.

### name

With session: this chat's title. The user can then pick this chat to send a new message to.

## Payload

### thread

The thread the batch is on.

### batch

The batch number on that thread.

### count

How many items the batch holds.

### kind

"nudge": the user asks for an update. "request": a new message from the user. Both: see text.

### request

On a request: the id create_thread takes as request.

### text

On a nudge or a request: what to do. Follow it; read no answers. On answers: the reply reopened a finished thread.
