// Home's header, four ways. Servers, sessions and threads are invented.
const svg = (d, s, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const P = {
  desktop: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  filter: '<path d="M3 7h18M6.5 12h11M10 17h4"/>', down: '<path d="m6 9 6 6 6-6"/>',
  yes: '<path d="m5 12 5 5 9-10"/>', x: '<path d="M7 7l10 10M17 7 7 17"/>',
  pen: '<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M18.5 3.5a2 2 0 0 1 2.8 2.8L13 14.5 9.5 15l.5-3.5z"/>',
  side: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', more: '<path d="M4 6h16M4 12h16M4 18h9"/>',
  box: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
}
const ic = (n, s = 20, w) => svg(P[n], s, w)
const mark = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-hidden="true"><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M8 8.6V2.6M8 8.6l5.2 3M8 8.6l-5.2 3"/></g><g fill="currentColor"><circle cx="8" cy="8.6" r="2.6"/><circle cx="8" cy="2.6" r="2"/><circle cx="13.2" cy="11.6" r="2"/><circle cx="2.8" cy="11.6" r="2"/></g></svg>`
const dots = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>'
const SV = { st: ["Studio", "desktop"], of: ["Official server"], gr: ["Greenhouse", "desktop"], no: ["Field notes", "cloud"] }
const sign = (id, s) => (SV[id][1] ? ic(SV[id][1], s, 1.9) : mark(s))
const TINT = [["#4352cf", "#5db3f2", "#33c2ae"], ["#8b6cf0", "#262c8a", "#ff8a6b"], ["#5db3f2", "#8b6cf0", "#4352cf"], ["#262c8a", "#5db3f2", "#ff8a6b"]]
const orb = ([a, b, c]) => `<span class="orb" style="background:radial-gradient(circle at 26% 28%,${b},transparent 60%),radial-gradient(circle at 78% 72%,${c},transparent 50%),${a}"></span>`
const YOU = [
  { t: "Offline maps", s: "st", at: "10:42", l: "Which zoom levels should download by default?", n: 2 },
  { t: "Invoice template", s: "of", at: "10:31", l: "One tax line, or one for each item?", n: 1 },
  { t: "Spring bed layout", s: "gr", at: "10:12", l: "Raised beds along the fence, or by the shed?", n: 1 },
  { t: "Photo captions", s: "st", at: "09:50", l: "Keep the place names in the captions?", n: 1 },
]
const card = (x, i) => `<div class="card">${orb(TINT[i])}<div><div class="r1"><b>${x.t}</b><span class="m">${x.at}</span></div><p class="line">${x.l}</p><div class="ft"><span class="pill"><i class="dot"></i>${x.n} need${x.n > 1 ? "" : "s"} you</span><span class="srv">${sign(x.s, 13)}${x.s === "of" ? "" : SV[x.s][0]}</span></div></div></div>`
const foot = `<div class="foot"><span>${ic("clock", 16)}Snoozed <b>2</b></span><span>${ic("box", 16)}Archived <b>14</b></span></div>`
const cards = (only) => `<div class="list">${YOU.map((x, i) => (!only || only.includes(x.s) ? card(x, i) : "")).join("")}${foot}</div>`
const none = (filtered) => `<div class="list"><p class="none">${filtered ? "4 threads need you outside this filter.<b>Show everything</b>" : "You get a notification when an agent asks something.<b>See 3 with agent ›</b>"}</p>${foot}</div>`

const cap = (n = 3) => `<div class="gl cap"><span>${ic("bell", 22, 1.8)}${n ? `<b>${n}</b>` : ""}</span><span>${dots}</span></div>`
const tabs = (y, a = 3) => `<div class="bar"><div class="tabs gl"><span class="on">You <i>${y}</i></span><span>Agent <i>${a}</i></span></div><div class="go">${ic("pen", 22)}</div></div>`
const phone = (cls, head, body, o = {}) => `<div class="phone ui ${cls} ${o.cut ? "cut" : ""} ${o.se ? "se" : ""}"><div class="sb"><span>10:45</span><i></i></div>${head}<div class="scr" ${o.up ? `style="transform:translateY(-${o.up}px)"` : ""}>${body}</div>${o.cut ? "" : tabs(o.y ?? 4)}${o.over || ""}${o.cut ? "" : '<div class="home"></div>'}</div>`
const nav = (x) => `<div class="edge"></div><div class="nav">${x}</div>`
const need = (n) => (n === 0 ? "Nothing needs you" : n === 1 ? "1 thread needs you" : `${n} threads need you`)
const chev = (s = 13) => `<span class="chev">${ic("down", s, 2.6)}</span>`

// Rows for the filter's choices, shared by the sheet, the pill's panel and the menu.
const ck = (y) => `<span class="ck ${y ? "y" : ""}">${y ? ic("yes", 15, 3) : ""}</span>`
const srow = (id, v, y) => `<div class="row">${ck(y)}${sign(id, 20)}<div><b>${SV[id][0]}</b></div><span class="m">${v}</span></div>`
const ses = (t, m, v, y) => `<div class="row ${y ? "dim" : ""}">${ck(y)}<div><b>${t}</b><p class="m">${m}</p></div><span class="m">${v}</span></div>`
const servers = srow("st", "2 need you", 1) + srow("of", "1 needs you") + srow("gr", "1 needs you") + srow("no", "")

// A
const ta = (n, scope) => `<div class="ta ${scope ? "two" : ""}"><div><h2>${need(n)}</h2>${chev()}</div>${scope ? `<div class="sub">${ic("filter", 14, 2.4)}<u>${scope}</u></div>` : ""}</div>`
const A = (n, o = {}) => phone("a", nav(ta(n, o.scope) + cap(o.bell)), o.body || cards(o.only), o)
const q = (icon, t, s, y, dim) => `<div class="q ${dim ? "dim" : ""}"><span>${y ? ic("yes", 17, 2.6) : ""}</span><span>${icon}</span><div><b>${t}</b>${s ? `<small>${s}</small>` : ""}</div></div>`
const menu = `<div class="menu">${q("", "Everything", "4 need you")}<hr><p class="sec">Servers</p>${q(sign("st", 20), "Studio", "2 need you", 1)}${q(sign("of", 20), "Official server", "1 needs you")}${q(sign("gr", 20), "Greenhouse", "1 needs you")}${q(sign("no", 20), "Field notes", "")}<hr><p class="sec">Sessions that need you</p>${q("", "Tile packer", "Included with Studio", 1, 1)}${q("", "Photo tidy", "Included with Studio", 1, 1)}${q("", "Billing pages", "1 needs you")}${q("", "Garden plan", "1 needs you")}<hr>${q(ic("more", 19), "All 11 sessions…", "")}</div>`

// B
const B = (n, scope, o = {}) => phone("b", nav(`<div class="tb"><h2>${need(n)}</h2></div>${cap(o.bell)}`) + `<div class="scope ${scope ? "on" : ""}"><h2>${scope ? `in ${scope}` : n ? "everywhere" : "anywhere"}</h2>${chev(15)}${scope ? `<span class="x">${ic("x", 20)}</span>` : ""}</div>`, o.body || cards(o.only), o)
const sheet = `<div class="scrim"></div><div class="sheet"><p class="st">Show</p><h3>Servers</h3>${servers}<h3>Sessions</h3>${ses("Tile packer", "Included with Studio", "1 needs you", 1)}<div class="btn">Show 3 threads</div><div class="btn o">Show everything</div></div>`

// C
const chip = (id, n, on) => `<span class="${on ? "on" : ""}">${SV[id] ? sign(id, 14) + SV[id][0] : id}${n ? ` <i>${n}</i>` : ""}</span>`
const C = (n, chips, o = {}) => phone("c", nav(`<div class="ta"><h2>${need(n)}</h2></div>${cap(o.bell)}`) + `<div class="chips"><span class="f">${ic("filter", 18, 2.2)}</span>${chips}</div>`, o.body || cards(o.only), o)
const all = (on, n = 4) => chip("All", n, on)

// D
const pd = (n, scope) => `<div class="gl pd ${scope ? "two" : ""}">${scope ? `<span class="fi">${ic("filter", 16, 2.4)}</span>` : ic("filter", 20, 2.2)}<div>${need(n)}${scope ? `<small>${scope}</small>` : ""}</div>${scope ? `<span class="xx">${ic("x", 15, 2.6)}</span>` : ""}</div>`
const D = (n, o = {}) => phone("d", nav(`${pd(n, o.scope)}<div class="sp"></div>${cap(o.bell)}`), o.body || cards(o.only), o)
const morph = `<div class="scrim" style="background:rgb(20 16 10/.08)"></div><div class="morph"><div class="top"><span class="fi">${ic("filter", 16, 2.4)}</span>2 threads need you<span class="xx">${ic("x", 16, 2.6)}</span></div><h3>Servers</h3>${servers}<h3>Sessions</h3>${ses("Tile packer", "Included with Studio", "1 needs you", 1)}${ses("Billing pages", "invoices · 2 threads", "1 needs you")}${ses("Garden plan", "allotment · 1 thread", "1 needs you")}<div class="btn o">Show everything</div></div>`

// Today, and iPad with A
const now = (scope, o) => phone("now", nav(`<div class="gl">${ic("filter", 22)}</div><div class="sp"></div>${cap()}`), `<h2>${scope ? "2" : "16"} need you. <em>3 with agent.</em></h2>${scope ? `<div class="strip1">${ic("filter", 16)}${scope}<b>Clear</b></div>` : ""}${cards(scope && ["st"])}`, o)
const td = (at, c, t, m) => `<div class="td"><span class="m t">${at}</span><i class="dot" style="background:${c}"></i><div>${t}<p class="m">${m}</p></div></div>`
const pad = (n, o = {}) => `<div class="pad ui"><div class="sb"><span>10:45 Mon 28 Dec</span><i></i></div><div class="side"><div class="nav"><div class="gl">${ic("side", 22, 1.8)}</div><div class="sp"></div>${cap()}</div><div class="in">${ta(n, o.scope)}<div class="today on">${ic("clock", 19)}Today</div>${cards(o.only).replace(foot, "")}</div>${tabs(n)}${o.open ? menu : ""}</div><div class="pane"><div><h2>Today</h2>${td("10:42", "var(--ag)", "Offline maps asks which zoom levels to download", "Studio")}${td("10:31", "var(--ag)", "Invoice template asks about tax lines", "Official server")}${td("10:20", "#6f9a80", "Seed list finished", "Greenhouse")}${td("09:58", "#aaa59e", "Tile packer drew the coast tiles", "Studio")}<h3>Coming back</h3><div class="td"><span class="m">Tomorrow</span>Shelf labels</div><div class="td"><span class="m">On reply</span>Trail signs</div></div></div></div>`

const cut = { cut: 1 }
const F = {
  "today-home": () => now("", cut), "today-filtered": () => now("Studio", cut),
  "a-home": () => A(4), "a-open": () => A(2, { scope: "Studio", only: ["st"], over: menu, y: 2 }),
  "a-filtered": () => A(2, { ...cut, scope: "Studio", only: ["st"] }),
  "a-several": () => A(3, { ...cut, scope: "Studio, Billing pages (Official server)", only: ["st", "of"] }),
  "a-zero": () => A(0, { ...cut, body: none(), bell: 0 }),
  "a-zero-filtered": () => A(0, { ...cut, scope: "Field notes", body: none(1) }),
  "a-large": () => A(128, { ...cut, bell: "99+", se: 1 }),
  "a-scrolled": () => A(16, { ...cut, up: 84, bell: 28 }),
  "b-home": () => B(4), "b-open": () => B(2, "Studio", { only: ["st"], over: sheet, y: 2 }),
  "b-filtered": () => B(2, "Studio", { ...cut, only: ["st"] }),
  "b-several": () => B(3, "Studio and 1 more", { ...cut, only: ["st", "of"] }),
  "b-zero": () => B(0, "", { ...cut, body: none(), bell: 0 }),
  "b-large": () => B(128, "", { ...cut, bell: "99+" }),
  "c-home": () => C(4, all(1) + chip("st", 2) + chip("of", 1) + chip("gr", 1)),
  "c-filtered": () => C(2, all(0) + chip("st", 2, 1) + chip("of", 1) + chip("gr", 1), { ...cut, only: ["st"] }),
  "c-several": () => C(3, all(0) + chip("st", 2, 1) + chip("Billing pages", 1, 1) + chip("gr", 1), { ...cut, only: ["st", "of"] }),
  "c-zero": () => C(0, all(1, 0) + chip("st") + chip("of") + chip("gr"), { ...cut, body: none(), bell: 0 }),
  "c-large": () => C(128, all(1, 128) + chip("st", 71) + chip("of", 40) + chip("gr", 17), { ...cut, bell: "99+" }),
  "d-home": () => D(4), "d-open": () => D(2, { scope: "Studio", only: ["st"], over: morph, y: 2 }),
  "d-filtered": () => D(2, { ...cut, scope: "Studio", only: ["st"] }),
  "d-zero": () => D(0, { ...cut, body: none(), bell: 0 }),
  "d-large": () => D(128, { ...cut, bell: "99+" }),
  "d-scrolled": () => D(16, { ...cut, up: 84, bell: 28 }),
  "a-ipad": () => pad(4), "a-ipad-open": () => pad(2, { scope: "Studio", only: ["st"], open: 1 }),
}
for (const f of document.querySelectorAll("figure[id]")) f.insertAdjacentHTML("afterbegin", F[f.id]())
// Points from the foot of the status bar to the first card, read off the frames.
document.fonts.ready.then(() => {
  for (const t of document.querySelectorAll("[data-top]")) {
    const ui = document.querySelector(`#${t.dataset.top} .ui`)
    const zoom = ui.getBoundingClientRect().width / ui.offsetWidth
    const d = ui.querySelector(".card").getBoundingClientRect().top - ui.getBoundingClientRect().top
    t.textContent = Math.round(d / zoom - 62 - 1)
  }
})
