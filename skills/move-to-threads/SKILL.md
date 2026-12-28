---

name: move-to-threads
description: "Move a chat's active discussions, the actions the user must take and the open questions onto Threadwrangler threads, so the user can answer outside the chat. Use when a chat has open topics, to-dos or decisions that live only in the conversation, or when the user asks to move them to threads."
---

# Move to threads

Use this when a chat has open topics, things the user must do, or questions waiting on them,
and none of it is on a thread yet. The `threads` skill (`skill://threads/SKILL.md`) holds the
rules for running a thread: when to open one, how to ask, and how to read answers. Follow it.
This skill is only the sweep.

## 1. Inventory the chat

Go through this chat, and list:

- **Active discussions**: topics still moving, with a goal the user cares about.
- **Actions for the user**: things only they can do, such as an approval, a merge or a sign-in.
- **Open questions and decisions**: each one the user must settle, with any in-flight work that
  waits on it.

Drop what is finished or settled in the chat. Keep every open item, even a minor one.

## 2. Match to threads

Call `list_threads` once. Reuse a thread whose goal matches an item. Use one thread per topic:
group items that share a goal, and split items that do not. Create a thread (`create_thread`)
only when no match exists. Its title names the goal.

## 3. Write each page

A reader who has not seen the chat must be able to decide from the page. Follow the context rule
in the `threads` skill:

- Lead with the recommendation or the answer, then the situation with a real example.
- For each question, give the options and what each costs.
- Show pictures inline: an `Image` (`help` topic `images`), or a table or diagram (`help` topic
  `markdown`). Link every reference and say what it shows.

Use the blocks this way:

- A question: `Ask`, with the recommended option marked (`help` topic `asking`).
- A user action: `ActionRequired`, one step per item.
- A decision already made: a one-line `Decision`.
- In-flight work that waits on a decision: a status line on the same thread as that decision.

Replace blocks by their stable id. Use `put_blocks` for several at once. Never put a secret,
token, password or key on a page or in chat. If a step needs one, tell the user to give it
outside Threadwrangler.

## 4. Set state and listen

For each thread, call `set_state`. Use `waiting` when the user must answer or act; the server
accepts it only with an open `Ask` or `ActionRequired`. Use `blocked` when you cannot go on, and
`active` otherwise. Keep the summary to one plain line.

Subscribe to the `answers` event when you open or update a thread (`help` topic `listening`).

## 5. Reply in chat

Reply with only the thread links, one per line, each with its title. Do not repeat the questions
in the chat.
