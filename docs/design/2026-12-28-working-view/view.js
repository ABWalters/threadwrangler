// The page while the agent works. Query: s = one several ask, v = web phone list.
const q = new URLSearchParams(location.search)
const S = q.get("s") || "one", V = q.get("v") || "web"
const P = {
  prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>', right: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>', edit: '<path d="M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6"/><path d="m10 14 1-3 8-8 2 2-8 8z"/>',
}
const ic = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`
// The web's arc and the system spinner on iOS, as the two components draw them today.
const arc = (s = 18) => `<svg class="arc" width="${s}" height="${s}" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7"/><circle class="h" cx="9" cy="9" r="7"/></svg>`
const sys = (s = 20) => `<svg class="sys" width="${s}" height="${s}" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M10 2v4" opacity="${1 - i * 0.11}" transform="rotate(${-i * 45} 10 10)"/>`).join("")}</svg>`
const spin = V === "web" ? arc : sys
const ask = S === "ask"
const works = S === "several" ? WORK : [WORK[0]]

const work = () => `<section class="work"><header>In progress${works.length > 1 ? ` · ${works.length}` : ""}${ask ? "" : "<span>Nothing for you to do</span>"}</header>${works.map((w) => `<div class="row">${spin()}<div><b>${w.t}</b><p>${w.l}</p></div><time>${w.el}<small>${w.of || ""}</small></time></div>`).join("")}</section>`
const question = () => `<section class="ask"><h3>${Q}</h3><div class="o">Wi-Fi only</div><div class="o">Ask each time<em>Recommended</em></div><div class="o">Always</div></section>`
const show = `<button class="show"><span>Show the page</span>${ic("down", 16)}</button>`
const inner = () => work() + (ask ? question() : "") + show

const status = `<span class="st ${ask ? "you" : ""}"><i></i>${ask ? "Waiting on you" : "With agent"}</span>`
const dock = `<div class="dockwrap"><div class="reply">${ask ? "<b>1</b>" : ""}<span>Reply…</span><div class="go">${ask ? "Answer" : "Next"}</div></div></div>`
const meta = `<div class="meta"><i class="ok"></i><i class="ok"></i><i></i><span>2 of 3 · 10:57</span>${ic("down", 14)}</div>`
const need = ask ? 8 : 7, away = ask ? 3 : 4

const agentRow = ([t, , time], on) => `<div class="rw ${on ? "on" : ""}">${arc(14)}<span>${t}</span><time class="num">${time}</time></div>`
const side = () => `<aside class="list"><div class="lt">${ic("left")}<span>${need} threads need you${ic("down", 15)}</span>${ic("plus")}</div>${ask ? `<div class="here"><b>${T}</b><ul><li><i>1</i>${Q}</li></ul></div>` : ""}${YOU.map((t) => `<div class="rw"><span>${t}</span></div>`).join("")}<div class="fd" style="margin-top:14px">With agent <span>${away}</span>${ic(ask ? "next" : "down", 14)}</div>${ask ? "" : agentRow([T, "", WORK[0].el], 1) + AGENT.map((a) => agentRow(a)).join("")}<div class="fd">Finished <span>7</span>${ic("next", 14)}</div></aside>`
const pane = `<aside class="pane"><h4>Goal</h4>Walkers can open a map with no signal.<ul><li class="y">Build the map packs</li><li class="y">Walk a trail with no signal</li><li>Release to everyone</li></ul></aside>`
const web = () => `${side()}<main class="sheet"><header class="bar">${status}${ic("prev")}${ic("next")}${ic("dots")}${ic("right")}</header><article class="col"><h1>${T}</h1>${meta}${inner()}</article>${pane}${dock}</main>`

const sb = '<div class="sb"><span>10:57</span><i></i></div>', hm = '<div class="hm"></div>'
const phone = () => `${sb}<div class="top"><div class="nav"><div class="gl">${ic("prev", 20)}</div>${status}<div class="gl"><span>${ic("prev", 20)}</span><span>${ic("next", 20)}</span><span>${ic("dots", 20)}</span></div></div><h1>${T}</h1>${meta}</div><div class="sheet" style="top:214px">${inner()}</div>${dock}${hm}`
const tint = (i) => { const [a, b, c] = TINTS[i % 4]; return `--o1:${a};--o2:${b};--o3:${c}` }
const list = () => `${sb}<div style="padding:62px 16px 0"><div class="fx"><div class="big grow">7 threads need you</div><div class="gl">${ic("dots", 20)}</div></div><div class="cards">${[[T, WORK[0].t, WORK[0].el], ...AGENT].map((t, i) => `<div class="card"><span class="orb" style="${tint(i)}"></span><div class="grow"><div class="n"><b>${t[0]}</b>${sys(14)}<span class="c m num">${t[2]}</span></div><p class="m">${t[1]}</p></div></div>`).join("")}</div></div><div class="dockwrap" style="padding:0 14px 26px;background:none"><div class="fx"><div class="tabs grow"><span>You <i>7</i></span><span class="on">Agent <i>4</i></span></div><div class="new1">${ic("edit", 21)}</div></div></div>${hm}`
document.body.className = V === "web" ? "web" : "ph"
if (V === "list") document.body.style.background = "#fff"
document.body.innerHTML = { web, phone, list }[V]()
