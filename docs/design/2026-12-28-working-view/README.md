# While the agent works (2026-12-28)

[Board](board.html), sample data only. The board is a sketch; `shots/built-*` are captures of the built web app and phone list with the same sample data.

One quiet version: the existing work list (spinner, title, line, time) inside the thin border the
page's other cards have. The rest of the page folds under "Show the page". New questions stay
visible. Threads with work running show a small spinner in the Agent list.

An earlier round with a progress line, an orb and a timeline was rejected as too loud.

![One item on the web](shots/one-web.webp)
![Several items on the web](shots/several-web.webp)
![A new question on the web](shots/ask-web.webp)
![One item on iPhone](shots/one-phone.webp)
![Several items on iPhone](shots/several-phone.webp)
![A new question on iPhone](shots/ask-phone.webp)
![The Agent list on iPhone](shots/agent-list-phone.webp)

`screen.html?s=one&v=web` draws each screen; `view.js` lists the values. `shots/now-*` are captures
of the real web app. DESIGN.md says work in progress is "never a card", so building this changes
that rule.
