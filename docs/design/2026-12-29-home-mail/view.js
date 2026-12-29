// Invented content. ms: [done, total]; the next milestone is the current one.
const T=[
{t:"Trail map app: offline tiles and the release build",s:"Build 14 is on your phone: install it and sign in",n:1,u:0,w:"12 min",h:"Studio",ms:[1,7],pin:1,o:["#4a53c4","#8f6ee6","#6fb4f0"]},
{t:"Recipe site: pick a search page and a one-sheet print layout",s:"Two layouts are ready to compare",n:1,u:6,w:"now",h:"Studio",ms:[2,5],o:["#3a45b8","#2c3390","#4a53c4"]},
{t:"Photo backup",s:"Copied 18,200 of 24,000 photos. The rest should finish tonight.",n:0,u:2,w:"4 min",h:"Laptop",ms:[1,4],o:["#5b8fe0","#6fb4f0","#5fbfa8"]},
{t:"Garden sensor: battery life",s:"How long should it sleep, and may it skip the nights?",n:2,u:0,w:"16 min",h:"Studio",o:["#363f9e","#4a53c4","#8f6ee6"]},
{t:"Choir newsletter for January",s:"Draft is with the printer until Monday",n:0,u:0,w:"1 h",h:"Laptop",ms:[3,4],o:["#7a62d8","#4a53c4","#e58f7a"]},
{t:"Budget sheet: import bank files",s:"Categories now match the bank's export",n:0,u:1,w:"2 h",h:"Studio",o:["#2f3a96","#6fb4f0","#5fbfa8"]},
{t:"Language cards: lighter design with fewer borders",s:"Working on your two comments about the tab bar",n:3,u:1,w:"3 h",h:"Studio",ms:[4,6],o:["#5a55cc","#8f6ee6","#363f9e"]},
{t:"Home server: renew certificates",s:"Renewed. The next check is on 14 March.",n:0,u:0,w:"Mon",h:"Laptop",o:["#4a7fd6","#363f9e","#6fb4f0"],y:1},
{t:"Bike route planner: show the climbs",s:"Choose how steep a hill counts as steep",n:1,u:0,w:"Mon",h:"Studio",ms:[0,3],o:["#8068dc","#6fb4f0","#4a53c4"],y:1},
{t:"Podcast notes: cleaner transcripts",s:"Speaker names are fixed in all 12 episodes",n:0,u:4,w:"Sun",h:"Laptop",ms:[2,3],o:["#3f49bb","#5fbfa8","#6fb4f0"],y:1}]
const ic=(p,z=22,w=1.8)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
const I={bell:ic('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
more:ic('<path d="M5 12h.01M12 12h.01M19 12h.01"/>',22,3),chev:ic('<path d="m6 9 6 6 6-6"/>',18,2),
pen:ic('<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a2.1 2.1 0 1 1 3 3L12 15l-4 1 1-4Z"/>'),
host:ic('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',14)}
const PIN='<svg class="pin" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8v2l-1 1v6l3 3v2h-5v6h-2v-6H6v-2l3-3V5L8 4z"/></svg>'
const orb=(o,z)=>`<span class="orb" style="width:${z}px;height:${z}px;background:radial-gradient(circle at 78% 80%,${o[2]} 0,transparent 48%),radial-gradient(circle at 25% 22%,${o[1]} 0,transparent 62%),${o[0]}"></span>`
// Segmented ring: green = done, thicker cobalt = current, grey = remaining.
function ring(ms,z,w,gap){if(!ms)return "";const[d,n]=ms,r=(z-w-1.4)/2,c=2*Math.PI*r,a=c/n;let s=""
 for(let i=0;i<n;i++){const cur=i===d,col=i<d?"var(--done)":cur?"var(--agent)":"var(--strong)"
 s+=`<circle cx="${z/2}" cy="${z/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${cur?w+1.4:w}" stroke-dasharray="${a-gap} ${c-a+gap}" stroke-dashoffset="${-(i*a+gap/2)}"/>`}
 return `<svg width="${z}" height="${z}" viewBox="0 0 ${z} ${z}" role="img" aria-label="${d} of ${n} milestones done"><g transform="rotate(-90 ${z/2} ${z/2})">${s}</g></svg>`}
const need=n=>n===1?"1 needs you":`${n} need you`
const mark={
0:x=>`${x.u?`<span class="chip">${x.u} updated</span>`:""}${x.n?`<span class="chip">${need(x.n)}</span>`:""}`,
A:x=>x.n?`<span class="n">${x.n}</span>`:x.u?'<span class="dot"></span>':"",
B:x=>x.n?`<span class="st">${need(x.n)}${x.u?`, ${x.u} new`:""}</span>`:x.u?`<span class="st q">${x.u} new</span>`:"",
C:x=>`<span class="g">${ring(x.ms,36,2.6,3)}${x.n?`<b>${x.n}</b>`:x.u?'<span class="dot"></span>':""}</span>`}
const R={
0:x=>`<div class="row">${orb(x.o,31)}<div class="body"><div class="l1"><span class="t">${x.t}</span>${x.pin?PIN:""}<span class="time">${x.w}</span></div><div class="two" style="color:${x.u||x.n?"var(--ink)":"var(--mut)"}">${x.s}</div><div class="chips">${mark[0](x)}<span class="host mut">${I.host}${x.h}</span></div>${x.ms?`<div class="strip">${Array.from({length:x.ms[1]},(_,i)=>`<u class="${i<x.ms[0]?"dn":i===x.ms[0]?"cu":""}"></u>`).join("")}<span class="mut">${x.ms[0]} of ${x.ms[1]}</span></div>`:""}</div></div>`,
A:x=>`<div class="row ${x.u?"un":""} ${x.n?"nd":""}"><span class="av">${ring(x.ms,44,2.4,3.4)}${orb(x.o,32)}</span><div class="body"><div class="l1"><span class="t">${x.t}</span>${x.pin?PIN:""}<span class="time">${x.w}</span></div><div class="l2"><div class="s two"><span class="host">${x.h} · </span>${x.s}</div><i>${mark.A(x)}</i></div></div></div>`,
B:x=>`<div class="row ${x.u?"un":""} ${x.n?"nd":""}">${orb(x.o,12)}<div class="body"><div class="l1"><span class="t">${x.t}</span>${x.pin?PIN:""}<span class="time">${x.w}</span></div><div class="s one">${x.s}</div><div class="meta">${mark.B(x)}${mark.B(x)?"<span>·</span>":""}<span>${x.h}</span>${x.ms?`<span class="r">${x.ms[0]} of ${x.ms[1]}${ring(x.ms,18,2.4,1.8)}</span>`:""}</div></div></div>`,
C:x=>`<div class="row ${x.u?"un":""} ${x.n?"nd":""}">${mark.C(x)}<div class="body"><div class="l1"><span class="t">${x.t}</span><span class="time">${x.w}</span></div><div class="l1"><span class="s one">${x.s}</span><span class="time">${x.h}</span></div></div></div>`}
const SB=`<div class="sb">16:10<span>5G <svg width="26" height="13" viewBox="0 0 26 13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="#999"/><rect x="2" y="2" width="14" height="9" rx="2" fill="#1d1a17"/><rect x="24" y="4" width="1.6" height="5" rx="1" fill="#999"/></svg></span></div>`
const head=`<div class="head"><h1>5 threads need you ${I.chev}</h1><div class="acts"><i>${I.bell}<b>3</b></i><i>${I.more}</i></div></div>`
const you='<span class="on">You <em>5</em></span>',ag='<span>Agent <em>6</em></span>'
const pill=`<div class="fade"></div><div class="bar"><div class="seg"><span class="on"><div>You <em>5</em></div></span><span><div>Agent <em>6</em></div></span></div><span class="fab">${I.pen}</span></div>`
const rows=(d,f=()=>1)=>T.filter(f).map(R[d]).join("")
const P={0:()=>head+`<div class="list">${rows(0)}</div>`+pill,A:()=>head+rows("A")+pill,
B:()=>head+`<div class="tabs">${you}${ag}</div>`+rows("B")+`<span class="fab" style="position:absolute;right:18px;bottom:34px">${I.pen}</span>`,
C:()=>head+`<h2 style="padding-top:4px">Pinned</h2>${rows("C",x=>x.pin)}<h2>Today</h2>${rows("C",x=>!x.pin&&!x.y)}<h2>Earlier</h2>${rows("C",x=>x.y)}<div class="flat">${you}${ag}${I.pen}</div>`}
const phone=d=>`<div class="phone d${d}">${SB}${P[d]()}<div class="home"></div></div>`
