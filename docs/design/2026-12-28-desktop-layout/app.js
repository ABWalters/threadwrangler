// Desktop thread page in four directions. Query: d=A..D, l and r = 1 open or 0 collapsed,
// home = list | today | zero, tip = l | r, scroll = pixels.
const q = new URLSearchParams(location.search);
const S = { d: q.get("d") || "A", l: q.get("l") !== "0", r: q.get("r") !== "0", home: q.get("home"), tip: q.get("tip") };
// Home shows the threads in the sheet, so there is no list beside it.
const alone = S.home === "list" || S.home === "zero";
if (alone) S.l = false;
const I = {
  left: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  right: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  talk: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
};
const ic = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const N = THREADS.length;
const btn = (n, label, key, cls = "") => `<button class="ib ${cls}" aria-label="${label}">${ic(n)}<span class="tip">${label}${key ? ` <kbd>${key}</kbd>` : ""}</span></button>`;
const tog = (side) => {
  const open = S[side], left = side === "l";
  const what = left ? "threads" : "details";
  const n = left ? N : 2;
  const words = left ? `${N} need you` : "2 questions";
  return `<button class="ib tog ${open ? "" : "shut"} ${S.tip === side ? "show" : ""}" data-side="${side}" aria-expanded="${open}" aria-label="${open ? "Hide" : "Show"} ${what}${open ? "" : `, ${words}`}">${ic(left ? "left" : "right")}${open ? "" : `${S.home && !left ? "" : `<b>${S.d === "C" ? words : n}</b>`}`}<span class="tip ${left ? "" : "tr"}">${open ? "Hide" : "Show"} ${what} <kbd>${left ? "[" : "]"}</kbd></span></button>`;
};
const row = (t, i) => {
  const here = i === 0 && S.home === null;
  return `<a class="row ${here ? "here" : ""} ${t[4] ? "new" : ""}" ${here ? 'aria-current="page"' : ""} href="#"><span class="t">${t[0]}</span>${t[3] > 1 ? `<span class="n" title="${t[3]} need you">${t[3]}</span>` : ""}<span class="q">${t[1]}</span></a>${S.d === "D" && here ? `<ol class="nest">${QS.map((x, j) => `<li><a href="#q${j + 1}"><i>${j + 1}</i>${x}</a></li>`).join("")}</ol>` : ""}`;
};
const QS = ["Which zoom levels ship in the first release?", "May packs update over mobile data?"];
const fold = (w, n) => `<button class="fold">${w}<span>${n}</span>${ic("next", 14)}</button>`;
const list = () => `<aside class="side left" aria-label="Threads" ${S.l ? "" : "inert"}><div class="in">
  <div class="lh">${S.d === "C" || S.d === "D" ? tog("l") : ""}<button class="lt">${N} threads need you${ic("down", 15)}</button>${btn("plus", "Start a thread", "C", "add")}</div>
  <nav class="rows">${THREADS.map(row).join("")}</nav>
  <div class="folds">${fold("With agent", 3)}${fold("Finished", 7)}</div></div></aside>`;
const miles = () => `<ul class="ms"><li class="ok">${ic("check", 14)}Build the map packs</li><li class="ok">${ic("check", 14)}Walk a trail with no signal</li><li><i></i>Release to everyone</li></ul>`;
const quests = () => `<h2>Needs you here</h2><ol class="qs">${QS.map((x, j) => `<li><a href="#q${j + 1}"><i>${j + 1}</i>${x}</a></li>`).join("")}</ol>`;
const goal = () => `<h2>Goal</h2><p>Walkers can open a map with no signal.</p>${miles()}`;
const about = () => `<h2>Also in Trail map app</h2><p><a href="#">Elevation profile draws gaps</a><a href="#">Search finds closed trails</a></p>`;
const outline = () => `<h2>On this page</h2><ol class="out"><li class="now"><a href="#">What ships first</a></li><li class="ask"><a href="#q1"><i>1</i>${QS[0]}</a></li><li><a href="#">What the test walk showed</a></li><li><a href="#">Updates over mobile data</a></li><li class="ask"><a href="#q2"><i>2</i>${QS[1]}</a></li></ol>`;
const todayLog = () => `<ul class="log">${LOG.map((x) => `<li><time>${x[0]}</time><i class="${x[2]}"></i>${x[1]}</li>`).join("")}</ul>`;
const right = () => `<aside class="side right" aria-label="About this page" ${S.r ? "" : "inert"}><div class="in">${S.d === "C" ? `<div class="lh rh">${tog("r")}</div>` : ""}${
  S.home ? (S.home === "today" ? `<h2>With agent</h2>${AGENT.map((a) => `<p>${a[0]}<small>${a[1]}</small></p>`).join("")}<h2>Coming back</h2><p>Garden shelf labels<small>Tomorrow</small></p>` : `<h2>Today</h2>${todayLog()}`)
  : S.d === "B" ? outline() : S.d === "D" ? goal() + about() : quests() + about()}</div></aside>`;
const ask = (n, t, o, rec) => `<section class="ask" id="q${n}"><h3>${t}</h3>${o.map((x, i) => `<label><input type="radio" name="q${n}" /><span>${x}</span>${i === rec ? "<em>Recommended</em>" : ""}</label>`).join("")}<label class="own"><input type="radio" name="q${n}" /><span>Type your own answer…</span></label><button class="skip">Skip</button></section>`;
const bar = () => `<header class="bar">${alone || S.d === "C" || S.d === "D" ? "" : tog("l")}<span class="st"><i></i>${S.home ? "Home" : "Waiting on you"}</span><span class="bt">Offline maps: first release</span><span class="gap"></span>${S.home ? "" : btn("prev", "Previous thread", "K") + btn("next", "Next thread", "J") + btn("more", "Snooze, archive and more", "S")}${S.d === "C" ? "" : tog("r")}</header>`;
const body = () => `<article class="col">
  <h1>Offline maps: first release</h1>
  <p class="note">The packs are built. Two choices are left before the release.</p>
  <button class="meta"><i class="ok"></i><i class="ok"></i><i></i> 2 of 3 <span>10:42</span>${ic("down", 14)}</button>
  <section class="bk new"><h2>What ships first</h2>
    <p>All nine map packs work with no signal on both test phones. What is left to settle is how much detail each one carries.</p>
    <ul><li>Level 14 shows paths and contours, at 48 MB a region.</li><li>Level 15 adds single buildings, at 131 MB a region.</li><li>Three regions have checked trail data. The other six are marked as unchecked.</li></ul>
    ${ask(1, QS[0], ["Up to 14, with 15 as an extra download", "Up to 14 only", "Up to 15 for every region"], 0)}</section>
  <section class="bk"><h2>What the test walk showed</h2>
    <p>I opened every pack on a recorded 11 km walk. The map kept up, and the battery lost 9 percent in three hours. Two contour labels overlap near the summit; they are easy to read and I left them. <span class="cc">${ic("talk", 14)}1</span></p></section>
  <section class="bk"><h2>Updates over mobile data</h2>
    <p>Trail data changes about twice a month. An update is 3 to 6 MB for a region.</p>
    ${ask(2, QS[1], ["Wi-Fi only", "Ask each time", "Always"], 1)}</section>
  <button class="done">${ic("check", 15)}2 done${ic("next", 15)}</button>
</article>`;
const homeRows = (a) => a.map((t) => `<a class="hr ${t[4] ? "new" : ""}" href="#"><span class="t">${t[0]}</span><time>${t[2]}</time><span class="q">${t[1]}</span>${t[3] > 1 ? `<span class="n">${t[3]} need you</span>` : ""}</a>`).join("");
const home = () => S.home === "today" ? `<article class="col hm"><h1>Today</h1>${todayLog()}</article>`
  : S.home === "zero" ? `<article class="col hm zero"><h1>Nothing needs you</h1><p class="note">Three threads are with the agent. The next question shows up here.</p><h2>With agent</h2>${homeRows(AGENT)}<div class="folds">${fold("Finished", 7)}</div></article>`
  : `<article class="col hm"><h1><button class="lt">${N} threads need you${ic("down", 22)}</button></h1><nav>${homeRows(THREADS)}</nav><h2>With agent</h2>${homeRows(AGENT)}<div class="folds">${fold("Finished", 7)}</div></article>`;
const reply = () => `<div class="dock"><div class="reply">${S.home ? "<span>Start a thread…</span>" + `<button class="to">To Trail map app</button>` : '<b class="cnt">2</b><span>Reply…</span><button class="go">Answer</button>'}</div></div>`;
const rail = () => `<button class="rail" aria-label="Show threads, ${N} need you"><b>${N}</b>${THREADS.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</button>`;
function draw() {
  document.body.className = `d${S.d} ${S.l ? "lo" : "lc"} ${S.r ? "ro" : "rc"} ${S.home ? "home h-" + S.home : ""}`;
  document.body.innerHTML = list() + (S.d === "D" ? `<div class="railbox">${tog("l")}${rail()}</div>` : "")
    + `<main class="sheet">${bar()}<div class="scroll">${S.home ? home() : body()}</div>${reply()}</main>` + right()
    + (S.d === "C" ? `<div class="fl">${tog("l")}</div><div class="fr">${tog("r")}</div>` : "");
  const sc = document.querySelector(".scroll");
  const bars = () => document.body.classList.toggle("scrolled", sc.scrollTop > 90);
  sc.addEventListener("scroll", bars);
  sc.scrollTop = Number(q.get("scroll") || 0);
  bars();
}
function flip(...sides) {
  const top = document.querySelector(".scroll").scrollTop;
  if (alone) { if (!sides.includes("r")) return; S.r = !S.r; }
  else if (sides.length === 2) { const show = !S.l && !S.r; S.l = S.r = show; } else S[sides[0]] = !S[sides[0]];
  S.tip = null;
  const { l, r } = S;
  document.body.classList.replace(l ? "lc" : "lo", l ? "lo" : "lc");
  document.body.classList.replace(r ? "rc" : "ro", r ? "ro" : "rc");
  clearTimeout(flip.t);
  flip.t = setTimeout(() => { draw(); document.querySelector(".scroll").scrollTop = top; }, 230);
}
document.addEventListener("click", (e) => {
  if (e.target.closest('a[href="#"]')) e.preventDefault();
  const t = e.target.closest(".tog");
  if (t) flip(t.dataset.side);
  else if (e.target.closest(".rail")) flip("l");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "[") flip("l");
  if (e.key === "]") flip("r");
  if (e.key === "\\") flip("l", "r");
});
draw();
