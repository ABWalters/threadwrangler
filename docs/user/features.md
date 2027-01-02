# Features

A **thread** is a status page that an agent keeps up to date. A page is made of **blocks**.
This describes the [local server](deployment.md). The
[hosted mode](../../apps/cloudflare/README.md) shows, answers and follows pages the same way; what
it lacks is in the [parity plan](../plans/2026-12-23-hosted-parity.md).

## Page blocks

The agent writes blocks. You never need their syntax.

| Block            | What you see                                                                        | What you can do                                           |
| :--------------- | :---------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| Text             | Headings, lists, tables, links, callouts, collapsible detail                        | Comment, or mark it Done                                  |
| Question         | A question with options, one marked as recommended                                  | Pick one (or several), type your own answer, or skip      |
| Question group   | Related questions in one card, one at a time                                        | Answer each, step back and forth (swipe on touch screens) |
| Action for you   | A task only you can do                                                              | Mark it done                                              |
| Message          | An email or chat message the agent wants to send in your name                       | Approve, edit, reject with a note, or skip                |
| Proposed steps   | A plan, one line per step, with owner and time                                      | Leave a step out                                          |
| Decision         | A settled question, who settled it and why; leaves at the agent's next page change  | Follow its link, comment                                  |
| Work in progress | What the agent is doing now and for how long                                        | Nudge it if it may have stopped                           |
| Note and status  | A short note or a state label                                                       | Comment                                                   |
| Requirements     | How something behaves: rules, scenarios, Given/When/Then                            | Open a scenario, comment on any line                      |
| Code and diff    | Highlighted code; diffs by file                                                     | Fold, copy, comment on a line                             |
| Diagram          | Mermaid or SVG drawings; flow, sequence and state ones use grey shapes; fit a phone | Comment                                                   |
| Picture          | A screenshot or image                                                               | View it full size, comment                                |
| Live preview     | A sandboxed piece of HTML with no network access                                    | Try it, comment                                           |
| Finished         | A summary and how long the work took                                                | Read it                                                   |

**Messages:** the server never sends anything. If the agent can send, approving lets it send exactly
that text to that recipient. If it cannot, you open it in your own app and mark it as sent. If the
agent changes an approved message, you have to approve it again.

Removed or replaced blocks move to **Earlier version**, with their comments.

**While the agent works:** the work list sits in a box at the top of the page, and the rest of the
page folds under "Show the page". A question still shows above that row. A thread with work running
has a small spinner in the Agent list; a thread waiting on you does not. If the work may have
stopped, the box says so and the page is not folded.

**Finished pages:** a finished page starts with a Finished block: its time, how long the work took and
the one-line summary. The blocks stay folded; "Show the page" opens them. A finished page is read only.
When you leave a finished page you have read, it is archived, and the notice says "Archived: <title>"
with **Undo**.

**Done with a block:** swipe a text block or a question to the left (or tick it in the margin, on a
computer) when you are finished with it. A question is skipped and closed in one go. The block
leaves the page and is listed at the end as "N done", with **Reopen** beside it. The agent is told
when your next reply goes, and does not write to the block again. Your close goes with your next
Send, so it takes effect then. You cannot close a task for you, a message to approve, or work in
progress.

**Length:** short parts stay short. A question or decision is one line, and the one-line work status
stays under 140 characters; the server refuses a longer one. A long text block is saved with a
warning. A page over its soft limit of 20 live blocks or 12,000 characters of prose is also saved,
with a warning to check that the page is up to date and on one topic. Code, diagrams, tables and
collapsible detail do not count. To fix it, remove stale blocks or move a new topic into its own
thread.

**Callouts:** a note, tip, important point, warning or caution in an agent's text is drawn as a box with
its own tint, a bar inside it and an icon, so it stands out from the prose. Each kind has its own
colour. The label (Note, Tip and so on) is always shown, so the kind does not depend on colour alone.

## The top of a page

The bar says whose turn it is. Once the title scrolls away, the title shows under that in the bar.
Below it are the title, the [status line](#status-line) and one small line: a mark for each
milestone, the count and the time. Tap the line to open the goal, the milestones, the server and the
owning session. The content sits on a white sheet below the top. **⋯** holds the rest: the session and its project, since when the page has that status,
its summary, **Earlier version**, and Snooze and Archive. A snoozed page says when it is back in
the bar, and **⋯** ends the snooze. An idle agent's page has **Nudge** under the status line.

While a page opens, its header stays in place. When this device has the thread's Home row, the title
and status come from that row. With no row (for example, from a link), the space stays blank until
the page arrives. A line draws itself under the title, and goes on while the page updates. A slow
or failed opening says so and offers **Try again**.

## Pictures and previews

A picture's space is set aside before it arrives, so the text does not move. It shows a small
spinner while it loads and **Try again** if it fails. Your browser or phone keeps pictures it has
loaded. A live preview starts at the height the agent gave, then takes its own.

## Attached files

An agent can attach a file from its repo, such as a plan, a decision or a finding. The page shows
it as a small row, or as a link inside a sentence. Files the text does not mention are under
**Other files**.

- Tap a file to read it full screen. Close it and you are back where you were.
- Comment on Markdown as on the page. Code, pictures and PDF are read only.
- A changed file has a bar in its margin. Tap the bar to see what changed. It does not notify you.
- If the agent's worktree is removed, you see the file from the main checkout, with a note.
- If the file is deleted or grows past 1 MB, you still see the last copy.

## Replying and commenting

- Answers, ticks, message decisions, comments and your free reply are held as drafts. **Send**
  sends them together. You have a few seconds (5 by default) to **Undo**.
- Comment with the **+** beside a block, on selected text, or on a code line. On a phone, tap a
  block and choose **Comment**.
- When you type in a field on the page, such as an answer or a question's text box, the page
  scrolls so that field stays above the keyboard. On a touch screen in a web browser, the reply bar
  at the bottom is hidden while that field has the keyboard, so it cannot cover the field. The bar
  comes back when you leave the field.
- A reply, comment or answer can carry up to 4 pictures. You can also dictate, if an OpenAI key
  is set up.
- If no agent is listening, the page says so and your answers wait. There is nothing to retry:
  they are delivered when an agent subscribes.
- Where a retry can help, the button reads **Trying…** and then says when it tried if the message is
  still stuck.
- After you send, the thread is **With agent** until the agent writes back. Questions you have not
  answered, and a wait or block that still holds, then show as waiting on you again. You are not
  notified twice about the same question.
- **Nudge** appears when an agent has written nothing for 30 minutes while it is its turn.

## Goal and milestones

For work of several steps, the agent gives a thread a goal and up to 12 milestones. Home rings the
thread's orb with one arc for each milestone: done, current or still to come. The page's line under the status line opens to the goal and the list. The
list folds to the strip while something needs you. A milestone under way goes hollow when
the thread goes quiet. A finished thread says what was left open. Only the agent edits them: to
change one, comment or reply. Reaching one sends no notification. An agent that adds several steps
to a thread with no milestones is reminded once to set them. The goal and milestones stay optional.

## Status line

Each Home row and page shows the agent's latest note, with its age. A row marks what needs you with
a count, or with a dot when only changes wait; a changed title is bold. If the agent changed the
thread's one-line summary after that note, the line shows the summary. Once an agent has written
nothing for 30 minutes on its turn, the line turns grey and gives the time of the last word, next to
**Nudge**. After you send, the page shows what you sent until the agent writes.

## Home

Home lists your threads and shows which ones need you. You can start a new thread there by
sending a message to a known agent session. On a wide screen the list is one sidebar beside the open
page, with the page's questions under its row (an iPad in landscape; in portrait it is one column, like
a phone). `[` hides the list to a thin rail, `]` hides the details beside the page, and `\` hides both.
Keyboard shortcuts: `J` and `K` to move, `R` to reply, `Ctrl`/`⌘` + `Enter` to send and open the next.

The title says how many threads need you: "2 threads need you", "1 thread needs you" or "Nothing
needs you". It says the same on both tabs. Its chevron opens the filter. While a filter is on, a line
under the title names what it shows.

Home has two tabs. **You** holds the threads that need you, and **Agent** holds the ones an agent
is working on. Finished threads sit at the bottom of You, under a "Finished" heading. They do not
count toward the number of things that need you.

Agents are asked to keep one thread per goal. A new goal gets a new thread that links the old
one, and a finished goal's thread is finished. To carry on with a finished thread, reply to it: it is
active again and your reply goes to the agent. If none is listening, the page says so and keeps the
reply. After twenty page changes since its title was set, the agent is asked to rename it or start a
new one. It is asked at most twice, a day apart. Renaming the thread starts the count again.

Once your start message is sent, only a short notice confirms it, and the thread appears when
the agent creates it. A card appears if the message is not delivered, or if no thread has
appeared after 15 minutes, so you can try again.

## Snooze, Archive and Tidy up

- **Snooze** hides a thread for 1 hour, 3 hours, until tomorrow or next week, until a time you pick,
  or until the agent replies. A new question brings it back.
  When you end a snooze yourself, Tidy up waits a full quiet period before it nudges.
- **Archive** hides it until you restore it or the agent writes to it again.
- **Tidy up** archives finished threads, nudges quiet agents and archives ones that stay
  silent. It never touches anything waiting on you. Change or turn off each rule in Settings.
- **One nudge at a time.** Tidy up nudges a quiet thread once. It does not nudge that thread again
  until you send something, press **Nudge**, or a snooze ends. A status line from the agent does
  not count.

## Pinned chats

Pin a chat to keep its threads at the top. Use **⋯** on a thread, the first row says **Pin** and
the chat's name, or use the pin beside a chat in the session filter under Home's title. A pinned
chat shows a small grey pin next to its threads. Pinned threads lead their groups on Home, in the
desk list, and in **Next**. A pin lasts until every thread in that chat is archived. It is stored
on the server, so every device shows the same pins. Pinned chats do not get through quiet hours.

## Moving a chat onto threads

Ask an agent to "move to threads" (the `move-to-threads` skill) when a chat has open topics,
actions for you or questions waiting on you. The agent sorts them onto threads, reusing one where
a thread already fits, and replies in the chat with only the links. Each thread names what you
need to decide or do, with a recommended answer.

## The chat card

In a chat whose host shows Threadwrangler's view (OpenCode does), a card appears when a thread needs
you or finishes. It is one line of text, with no box:

- **Needs you**, with the count when more than one thing waits, and the first open question or task.
- **Finished**, with the thread's finish summary.
- The thread's title, then **Open**. Open shows the thread's page through the host.

Click the line to open the page. To use the keyboard, Tab to **Open** and press Enter or Space.
Selecting text on the line does not open it. If the host will not open the page, the address appears
under the line so you can copy it. Answer on the page; the card does not take answers.

## Pages in the iOS app

The app draws a thread itself: text, code, diffs, diagrams, pictures, previews, cards and attached
files, with Send and Undo. On an iPad the text is larger (body 17pt, against 15pt on an iPhone). Tap a paragraph, list item, card or a code line's number to comment on
it. The comment box names what it is on in the piece's own words, with a cross to close it; tap the
words to go to the piece. The keyboard comes up with the box: if something else takes it in the
box's first second, the box takes it back. A wide table, code or diff scrolls sideways; a drag is not a tap. With VoiceOver, each piece has
its own comment button. Sections close, changes are marked and can be read back, and earlier
versions of the page open in the app. Your own answer to a question takes pictures and dictation. A
quiet page offers **Nudge**, and a snoozed or archived one says so in the bar.
The reply bar is one row, in the app and in the web viewer: your message and **Send** with a count
of what goes (only an arrow once you type). While questions are left, their count sits where **+**
comes in. **+** for a picture and the mic slide in once you tap
the message, or while there is a draft, a picture or a recording. While you record, **+** becomes discard, the mic becomes stop (read the words first) and
**Send** sends straight away. To speak a comment, tap a piece of the page, the mic, then **Add**:
the comment waits there while it is written down, and you can go on to the next one. Nothing is sent
until you press **Send**. A recording that could not be turned into text is kept, with **Try
again**, until you discard it or close the app. If you move on before the words arrive (another
comment, or another choice for a question), they are held above the reply bar and change nothing. Offline, it is tried again when you are back.

In your own build, select words in a paragraph to **Comment** on them or **Quote in reply**. Expo
Go cannot do this.

Unlike the web page, the app has no marker at the screen's edge for blocks that need you, no
outline of a long file and no animation for new blocks. Settings → turn **Native page** off to get
the web page back.

Links to other sites open in a panel inside the app by default. Settings → Links → turn **Open in
default browser** on to open them in your default browser instead. The setting is kept on this
device only, so each phone or iPad chooses its own. Mail links always open in Mail.

The app also connects to a hosted server. A build that names an official server opens on **Sign in**;
**Use my own server** takes an address instead. You sign in on the server's own page with an emailed
code. Each phone or other device signs in separately, and a sign-in stays while you use it, up to 90
days from when you made it. On a hosted server, Start a thread sends only to chats that listen.
It has no dictation, notifications, settings or web page view yet.

## Start a thread from Home

Write a message on Home and pick who gets it. An agent then opens a thread for it. You can undo
for a few seconds.

- On your own server you can pick any recent session.
- A chat that listens for your replies is listed by its title, on your own server and a hosted one.
- A listening chat that is offline stays in the list. Your message waits and arrives when it is back.

## Several servers in the iOS app

Settings → **Add a server** keeps the ones you have.

A server is shown the same way everywhere: a computer for your own, a cloud for your own on
Cloudflare, then its name. The official server is the Threadwrangler mark alone on cards and in a
thread's bar. To rename one, open it in Settings and type in **Name** (up to 24 characters). The name
is kept on this device. Leave it empty for the name from the address: `garden-shed.example.net`
reads "Garden shed".

- Home is one list, newest first. A row names its server while more than one can show. Previous,
  Next and the **Next** under the reply box go through one walk over all of them. It takes Home's
  order when you open a thread from Home, and keeps that order while you walk: a thread that moves
  up Home does not jump. A new thread joins at the end. Next goes to the next thread that needs
  you, and skips answered, finished, snoozed and archived ones. Previous can go back to any of them.
  Next stops at the end of the walk; open a thread from Home to start again.
- Home itself stays live. Going back to Home, or changing the filter or a pin, starts a new walk.
- The filter offers **Servers** and **Sessions** from every server, and shows whatever any tick
  covers. A session under a ticked server is shown as included. The filter holds for Home, Activity,
  the walk and its Next until you clear it, also after a restart. A thread opened from a
  notification or link outside it still opens; Next then starts at the top of the walk.
- While filtered, Home's title names the filter, and its chevron opens it. A thread page does not
  name the filter; Previous and Next still follow the filtered walk. Clear the filter from Home.
- A new thread goes to the server of the session you choose.
- An offline server keeps showing what it showed last, and Next steps over it. A signed-out server's
  threads are hidden until you sign in; what you had typed stays on the device.
- A thread link may name the server, `threadwrangler://thread/<server id>/<thread id>`. Without it
  the app asks when two servers have that thread.
- Quiet hours and Pause are one setting, written to every server. An offline one gets it when it is
  back. Where servers differ, Settings asks which to use. What to be told about is set per server,
  and each server may notify once in 30 minutes.
- Removing a server forgets its drafts and unsent messages on this device. If it cannot be reached,
  the app keeps telling it to stop notifying each time you open it.

## Notifications

Push notifications go only to the [iOS app](../../apps/ios/README.md), and are off until you turn
them on. The browser does not send any.

- You can be told when an agent needs you, or when a thread finishes.
- A notification is titled with your name for the server it came from, and opens its thread there.
- "Needs you" buzzes at most once every 30 minutes, and not while you are using the app.
- **Quiet hours** and **Pause** hold notifications. You get one summary when they end, unless you
  turn it off.

## A reply nobody read

A reply handed to a waiting agent is confirmed only when the agent reads it. Writing to the thread
does not confirm it. If it is not read within 5 minutes, the page says **Not read yet. Trying again
at** a time, and Home says **Not read**. The hub gives it out again at 5, 15 and 60 minutes. After
four tries the page says **Not read after 4 tries**, and your phone gets a push if you turned on
"Needs you" (not during quiet hours). **Try
again** starts the tries over. A reply that woke a session directly is not marked: the session was
given your words. If a session could not be woken and the wake may have gone through, the page says
**Not delivered yet. Trying again at** a time. The same session gets the same message only once.

## When something looks wrong

`pnpm threadwrangler explain <thread>`, run on the server's machine, says why a thread has its status,
whether it would be nudged and what happened to it. The server also keeps a short, size-limited log of
the agent's tool calls and of what happened to each send, without page contents or your words. The
hosted server keeps the same in Cloudflare for 7 days, with a line for each request (IP address
included). See [debugging](../debugging.md).

The OpenCode desktop app can show the threads that need you in its composer, with a pill that opens
the viewer. See [the OpenCode plugin](opencode-plugin.md).
