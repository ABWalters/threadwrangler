// Three ways to mark a block as updated and to close it. The thread and all its text are invented.
const svg = (d, s, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const P = {
  back: '<path d="m15 5-7 7 7 7"/>', fwd: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>', yes: '<path d="m5 12 5 5 9-10"/>',
  say: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/>', skip: '<path d="M5 5v14l9-7zM19 5v14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', box: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  pic: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  side: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
}
const ic = (n, s = 20, w) => svg(P[n], s, w)
const dots = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>'
const cur = '<svg class="cur" width="22" height="26" viewBox="0 0 22 26"><path d="M2 2v19l5-4.6 3.4 7.6 3.6-1.6-3.4-7.4H18z" fill="#1d1a17" stroke="#fff" stroke-width="1.6"/></svg>'

const chev = `<span class="cv">${ic("down", 14, 2.2)}</span>`
const cc = (n) => `<span class="cc">${ic("say", 12, 2.2)}${n}</span>`
const T = { form: "3. Booking form moved", plan: "Warning: floor plans", job: "2. What the nightly job does" }
// o: f (first on screen), mark, swipe (what it reveals), pre, post
const MARK = {
  edge: '<i class="edge"></i>', pale: '<i class="edge pale"></i>',
  dot: '<i class="mk up"></i>', ring: '<i class="mk"></i>', hit: '<i class="mk up hit"></i>',
}
const block = (inner, o) => `<section class="bk ${o.f ? "f" : ""} ${o.swipe ? "sw1" : ""}">${o.swipe || ""}<div class="in">${o.pre || ""}${inner}${MARK[o.mark] || ""}${o.post || ""}</div></section>`
const nd = (o) => (o.mark === "title" ? '<i class="nd"></i>' : "")
const h3 = (t, o) => `<h3><span class="t">${t}${nd(o)}</span>${chev}</h3>`
const form = (o = {}) => block(`${h3(T.form, o)}<p class="${o.sel ? "sel1" : ""}"><b>Done.</b> Tests pass in both projects. The form goes live first, because the reminder emails use the list it adds.</p>`, o)
const plan = (o = {}) => block(`<div class="warn"><b>Warning</b><p><code>floor-plans</code> has no backup, so it exists only on the office laptop and cannot be moved.</p></div>`, o)
const job = (o = {}) => block(`${h3(T.job, o)}<p><b>It only sends reminders for bookings that already exist.</b> It skips a room with no contact, and says so in the log.${cc(2)}</p><p>A failed run is tried again after ten minutes, three times at most.</p>`, o)
const op = (t, p) => `<div class="op"><i></i>${t}${p ? "<em>Agent’s pick</em>" : ""}</div>`
const day = (o = {}) => block(`<div class="ask"><p class="m">Question for you</p><q>Which day may the site close for the move?</q>${op("Sunday morning", 1)}${op("Tuesday evening")}<div class="op" style="color:var(--mut)">Skip</div></div>`, o)

const sb = '<div class="sb"><span>10:45</span><i></i></div>'
const nav = `<div class="nav thr"><div class="gl">${ic("back")}</div><div class="hd"><div class="a"><i class="dot"></i>Waiting on you</div><div class="b">Room bookings</div></div><div class="gl"><span>${ic("back")}</span><span>${ic("fwd")}</span><span>${dots}</span></div></div>`
const dock = `<div class="dk">Reply…<span class="b c">Answer</span></div>`
const chg = (n) => `<div class="chg"><span>${n} change${n > 1 ? "s" : ""}</span><span><b style="font-weight:600">Next</b>${ic("down", 11, 2.4)}</span></div>`
const snk = (t) => `<div class="snk">${ic("yes", 16, 2.6)}${t}<b>Undo</b></div>`
const phone = (body, over = dock, c = "") => `<div class="phone ui">${sb}${nav}<div class="scr pg ${c}">${body}</div>${over}<div class="home"></div></div>`
const touch = (x, y, w) => `${w ? `<i class="trail" style="left:${x}px;top:${y}px;width:${w}px"></i>` : ""}<i class="touch" style="left:${x}px;top:${y}px"></i>`
const doneAct = `<div class="act">${ic("yes", 20, 2.4)}Done</div>`
const skipAct = `<div class="act g">${ic("skip", 18, 2)}Skip and close</div>`
const doneLine = (n, names) => `<div class="done"><div class="h">${ic("yes", 14, 2.4)}<b>${n} done</b>${ic(names ? "down" : "fwd", 12, 2.4)}</div>${(names || []).map((t) => `<div class="r"><span>${t}</span><b>Reopen</b></div>`).join("")}</div>`

const line = `<div class="tl0 cost"><i>Updated</i>10:41<b>Show changes</b></div>`
const pill = `<div class="cnt cost">${ic("yes", 12, 2.2)}1</div>`
const stub = `<div class="dn1"><i class="mk tk">${ic("yes", 12, 3)}</i><span>${T.form}</span><i class="cv">${ic("fwd", 13, 2.2)}</i></div>`
const keys = `<div class="kbd">${["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((r) => `<div>${[...r].map((k) => `<i>${k}</i>`).join("")}</div>`).join("")}<div><i class="m">123</i><i class="s">space</i><i class="m">return</i></div></div>`
const card = `<div class="cmt"><div class="top">On “Done. Tests pass…”<span class="fin">${ic("yes", 13, 2.6)}Done with block</span></div><div class="ph">Comment…</div><div class="ft">${ic("pic", 20)}${ic("mic", 20)}<span class="b">Add</span></div></div>`
const mi = (i, t) => `<div class="mi">${ic(i, 19, 1.8)}<span>${t}</span></div>`
const menu = `<div class="scrim"></div><div class="sheet"><p class="st">Room bookings</p><div>${mi("clock", "Snooze")}${mi("box", "Archive")}${mi("yes", "Done blocks <em>2</em>")}${[T.form, "4. Old calendar switched off"].map((t) => `<div class="mi" style="margin-left:31px"><span>${t}</span><b>Reopen</b></div>`).join("")}</div></div>`

const F = {
  today: () => phone(plan({ f: 1, post: pill }) + form({ mark: "edge", pre: line, post: pill }) + job(), chg(1) + dock),
  "A-rest": () => phone(plan({ f: 1 }) + form({ mark: "edge" }) + job({ mark: "pale" }) + day(), chg(1) + dock),
  "A-swipe": () => phone(plan({ f: 1 }) + form({ mark: "edge", swipe: doneAct }) + job({ mark: "pale" }) + day(), dock + touch(180, 278, 120)),
  "A-after": () => phone(plan({ f: 1 }) + job({ mark: "pale" }) + day(), snk("Done: Booking form moved") + dock),
  "A-end": () => phone(job({ f: 1 }) + day() + doneLine(2, [T.form, T.plan]), dock),
  "A-ask": () => phone(job({ f: 1 }) + day({ swipe: skipAct }) + doneLine(2), dock + touch(180, 392, 120)),
  "B-rest": () => phone(plan({ f: 1, mark: "ring" }) + form({ mark: "dot" }) + job({ mark: "ring" }) + day(), chg(1) + dock),
  "B-tap": () => phone(plan({ f: 1, mark: "ring" }) + form({ mark: "hit" }) + job({ mark: "ring" }) + day()),
  "B-after": () => phone(plan({ f: 1, mark: "ring" }) + stub + job({ mark: "ring" }) + day(), snk("Done: Booking form moved") + dock),
  "C-rest": () => phone(plan({ f: 1 }) + form({ mark: "title" }) + job() + day(), chg(1) + dock),
  "C-card": () => phone(form({ f: 1, mark: "title", sel: 1 }), card + keys, "kb"),
  "C-list": () => phone(plan({ f: 1 }) + job() + day(), menu),
}

const TH = [
  ["Room bookings", "Which day may the site close for the move?", "10:41"],
  ["Summer reading list", "Two covers to choose from", "10:12"],
  ["Poster for the fair", "Which size should be printed?", "09:50"],
]
const list = TH.map(([t, l, at], i) => `<div class="card ${i ? "" : "sel"}"><div><div class="r1"><b>${t}</b><span class="m">${at}</span></div><p class="line">${l}</p><div class="ft"><span class="pill"><i class="dot"></i>1 needs you</span></div></div></div>`).join("")
const pad = (body) => `<div class="pad ui"><div class="sb"><span>10:45 Mon 28 Dec</span><i></i></div><div class="side"><div class="nav"><div class="gl">${ic("side")}</div><div class="sp"></div><div class="gl">${dots}</div></div><div class="in"><h2 class="s">3 need you. <em>1 with agent.</em></h2><div class="list">${list}</div></div></div><div class="pane"><div class="nav"><div class="hd"><div class="a"><i class="dot"></i>Waiting on you</div><div class="b">Room bookings</div></div><div class="gl">${ic("back")}</div><div class="gl">${ic("fwd")}</div><div class="gl">${dots}</div></div><div class="col">${body}</div>${dock}</div></div>`
const gutter = `<span class="gt">${ic("yes", 16, 2.6)}</span>${cur}<span class="tip">Done<kbd>D</kbd></span>`
F["A-ipad-touch"] = () => pad(plan({ f: 1 }) + form({ mark: "edge", swipe: doneAct }) + job({ mark: "pale" }) + doneLine(1))
F["A-ipad-pointer"] = () => pad(plan({ f: 1 }) + form({ mark: "edge", post: gutter }) + job({ mark: "pale" }) + doneLine(1))
