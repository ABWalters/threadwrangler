// Draws the frames for board.html. screens.html?p=web|phone&f=A-short,A-long (phones sit in one strip).
// States: short, long, open (the page shown), sent (a reply reopens it), next, today.
const P = { check: "m5 12.5 4.5 4.5L19 7.5", up: "M12 19V5m-6 6 6-6 6 6", down: "m6 9 6 6 6-6", next: "m9 6 6 6-6 6", prev: "m15 6-6 6 6 6", more: "M5 12h.01M12 12h.01M19 12h.01", side: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM9 4v16", plus: "M12 5v14M5 12h14" }
const ic = (n, s = 18, c = "") => `<svg class="${c}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === "more" ? 3 : 1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`
const TITLE = "Offline maps: first release"
const SHORT = "All nine map packs are live, and they work with no signal."
// 200 characters is the most an agent can write here.
const LONG = "All nine map packs are live, and they work with no signal. Level 15 is an extra download. Six regions still say “unchecked”, because their trail data has not been compared with the park maps."
const TOOK = "2 h 14 min", AT = "22:59"
const pill = (open) => `<div class="fold"><span>${open ? "Hide the page" : "Show the page · 3 blocks"}${ic("down", 14, open ? "up" : "")}</span></div>`
// B with a hand-drawn mark. One pen, as under "Sent.": 2 px, round ends, 600 ms ease-out after 120 ms.
const pen = (c, w, h, d) => `<svg class="pen ${c}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`
const UNDER = pen("under", 84, 10, "M2 6c16-3 36-4 55-2 8 .8 15 1.4 23 0")
const HEAD = {
  1: `<span class="ring">${ic("check")}</span><h3><span class="word">Finished.${UNDER}</span> <span class="mut">Took ${TOOK}.</span></h3>`,
  2: `<span class="ring">${pen("", 24, 24, "M5 12.8c1.7 1.1 3.2 2.8 4.3 4.9C11.300 13 14.700 8.700 20 5.300")}</span><h3>Finished. <span class="mut">Took ${TOOK}.</span></h3>`,
  3: `${pen("loose", 34, 32, "M3 17.500c3.200 1.900 6 5 8 9.200C14.800 17.500 21.500 9.500 31 4")}<h3>Finished. <span class="mut">Took ${TOOK}.</span></h3>`,
  4: `<h3><span class="word one-go">Finished.${pen("stroke", 106, 38, "M2 30c18-3 40-3.500 58-1.800 9 .9 16 2.800 21.500 7.300C85 25.500 91.500 16 103 8")}</span> <span class="mut">Took ${TOOK}.</span></h3>`,
}
const drawn = (n) => (sum, open) => V.B(sum, open).replace(/<div class="top">.*?<\/h3>/s, `<div class="top">${HEAD[n]}`)
const V = {
  A: (sum, open) => `<div class="card A"><div class="top"><span class="ring">${ic("check")}</span><h3>Finished. <span class="mut">Took ${TOOK}.</span></h3></div>
    <div class="rows"><div><span>Result</span><p>${sum}</p></div></div><p class="meta"><i class="dot"></i>Finished at ${AT}</p></div>${pill(open)}`,
  B: (sum, open) => `<div class="card B"><div class="top"><span class="ring">${ic("check")}</span><h3>Finished. <span class="mut">Took ${TOOK}.</span></h3></div>
    <p class="sum">${sum}</p><div class="foot">${open ? "Hide the page" : "Show the page"} <span class="mut">${open ? "" : "3 blocks"}</span>${ic("down", 18, open ? "up" : "")}</div></div>`,
  C: (sum, open) => `<div class="card C"><p class="kick">${ic("check", 16)}<b>Finished</b><span class="mut">${AT} · took ${TOOK}</span></p><p class="say">${sum}</p></div>${pill(open)}`,
}
for (const n of [1, 2, 3, 4]) V[`B${n}`] = drawn(n)
const SENT = `<div class="card"><div class="top"><span class="ring ag">${ic("up")}</span><h3>Sent. <span class="mut">With the agent.</span></h3></div>
  <div class="rows"><div><span>Reply</span><p>Add the two island regions as well.</p></div></div><p class="meta"><i class="dot ag"></i>Sent at 23:06</p></div>`
const blocks = `<div class="blk"><h2>What shipped</h2><p>Nine packs, 48 MB each. A walker picks a region and downloads it before leaving home.</p></div>
  <div class="blk"><h2>What the test walk showed</h2><p>I opened every pack on a recorded 11 km walk. The map kept up, and the battery lost 9 percent in three hours.</p></div>
  <div class="blk"><h2>Updates</h2><p>Trail data changes about twice a month.</p></div>`
const snk = (t) => `<div class="snk">${ic("check", 16)}<span>${t}</span><b>Undo</b></div>`
function parts(f) {
  const [v, s] = f.split("-")
  const old = v === "today", sent = s === "sent", open = s === "open"
  const body = old ? pill() : sent ? SENT + `<div class="fold"><span>Show the page as you sent it · 3 blocks${ic("down", 14)}</span></div>` : V[v](s === "long" ? LONG : SHORT, open) + (open ? blocks : "")
  // The card says the result, so the header drops it. B leaves the clock time to the header line.
  const head = `<h1>${TITLE}</h1>${old ? `<p class="words">${SHORT}</p>` : ""}<div class="seg"><i></i><i></i><i></i><span>3 of 3${old ? ` · ${AT} · took ${TOOK}` : v[0] === "B" ? ` · ${sent ? "23:06" : AT}` : ""}</span>${ic("down", 14)}</div>`
  const note = sent ? snk("Sent a reply") : s === "next" ? snk("Archived: Search finds closed trails") : old ? snk("Archived: finished") : ""
  return { body, head, note, sent }
}
const phone = (f) => { const x = parts(f)
  return `<div class="phone"><div class="sb">23:06<i></i></div><div class="nav"><span class="gl">${ic("prev")}</span><div class="who"><b><i class="dot" ${x.sent ? 'style="background:var(--ink)"' : ""}></i>${x.sent ? "With agent" : "Finished"}</b>Trail map app</div><span class="gl">${ic("prev")}${ic("next")}${ic("more")}</span></div>
  <div class="hd">${x.head}</div><div class="sheet">${x.body}</div><div class="fade"></div><div class="dock">${x.note}<div class="bar">Reply…<b>Next <i>11</i>${ic("next", 16)}</b></div></div><div class="hi"></div></div>` }
const ROWS = ["Spring concert ticket page", "Cover images load slowly", "Saturday pickup slots", "Import from a paper list", "Rehearsal calendar feed", "Allergen labels on every product", "Frost alert came two hours late", "Duplicate books after a sync", "Checkout: one page or three steps", "Garden shelf labels", "Elevation profile draws gaps"]
const web = (f) => { const x = parts(f), here = `<p class="here">${TITLE}</p>`
  return `<div class="web"><div class="left"><div class="lh">${ic("side")}11 threads need you${ic("down", 15)}${ic("plus")}</div>${ROWS.map((r) => `<p>${r}</p>`).join("")}
  <p class="ln">With agent <span>${x.sent ? 4 : 3}</span>${ic(x.sent ? "down" : "next", 15)}</p>${x.sent ? here : ""}<p class="ln">Finished <span>${x.sent ? 6 : 7}</span>${ic(x.sent ? "next" : "down", 15)}</p>${x.sent ? "" : here + "<p>Search finds closed trails</p><p>Shorter welcome email</p>"}</div>
  <div class="sheet"><div class="wb"><span class="st"><i class="dot" ${x.sent ? 'style="background:var(--ink)"' : ""}></i>${x.sent ? "With agent" : "Finished"}</span>${ic("prev")}${ic("next")}${ic("more")}${ic("side", 18, "up")}</div>
  <div class="col">${x.head}<div class="body">${x.body}</div></div><div class="fade"></div><div class="dock">${x.note}<div class="bar">Reply…<b>Next <i>· 11 need you</i>${ic("next", 16)}</b></div></div>
  <div class="right"><b>Goal</b>Walkers can open a map with no signal.<b></b><p>${ic("check", 15)}Build the map packs</p><p>${ic("check", 15)}Walk a trail with no signal</p><p>${ic("check", 15)}Release to everyone</p><b>Also in this session</b><p>Search finds closed trails</p><p>Elevation profile draws gaps</p></div></div></div>` }
const q = new URLSearchParams(location.search), f = (q.get("f") || "B-short").split(",")
if ("frames" in document.body.dataset) document.body.innerHTML = q.get("p") === "web" ? web(f[0]) : `<div class="strip">${f.map(phone).join("")}</div>`
