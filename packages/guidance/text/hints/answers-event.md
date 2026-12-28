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

## Payload

### thread

The thread the batch is on.

### batch

The batch number on that thread.

### count

How many items the batch holds.

### kind

"nudge": the user asks for an update; see text.

### text

On a nudge: what to do. Follow it; read no answers. On answers: the reply reopened a finished thread.
