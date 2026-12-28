---
name: inbox-event
title: The inbox event
description: "The inbox event: what a machine listens with and what a new message carries. Load it when you set up or change a listener."
---

## Description

A new message from the user for this machine: start a new chat with its prompt. It is delivered again until that chat calls create_thread with the request id (topic "inbox").

## Arguments

### name

The name this machine listens under, as the user's recipient picker shows it.

## Payload

### request

The message's id, which create_thread takes as request.

### title

A title for the new chat.

### prompt

The first prompt of the new chat: the message and how to answer it.
