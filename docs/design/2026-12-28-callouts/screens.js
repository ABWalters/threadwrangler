// Five ways to draw a callout, on one invented thread about a pottery studio's kiln.
const svg = (d, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const bang = '<path d="M12 16h.01"/><path d="M12 8v4"/>'
const ICON = {
  note: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  tip: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  important: `<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>${bang}`,
  warning: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"/>',
  caution: `<path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"/>${bang}`,
}
const ASK = '<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5M12 17h.01"/>'

// Each tone: [short, long]. A body is a list of paragraphs; an array inside it is a bullet list.
const TEXT = {
  note: [
    ["Times are local to the studio."],
    ["The new schedule starts on Monday. Bookings made before then keep their old times, and nobody has to book again.", "Members with a standing slot get one email that lists every date that moved."],
  ],
  tip: [
    ["Glaze firings on Thursday share one kiln load."],
    ["Load the tall pieces first. The top shelf then stays free for test tiles, which come out a day earlier.", "The <a>shelf plan</a> has a drawing for each kiln."],
  ],
  important: [
    ["Pick a firing day before Friday."],
    ["The gas supplier needs two working days’ notice. If no day is chosen by Friday, the next firing moves to the week after.", ["12 bowls are waiting for glaze.", "4 vases are promised for the market."]],
  ],
  warning: [
    ["Kiln 2 has no spare thermocouple."],
    ["Kiln 2 runs about 20 degrees hot. Anything fired there this week may craze, so the agent moved the porcelain to kiln 1. The readings are in the <a class=\"x\">firing log</a>.", "It moves back once two firings in a row stay within 5 degrees."],
  ],
  caution: [
    ["Deleting a load cannot be undone."],
    ["Clearing the old calendar deletes its bookings for good, including notes that members wrote themselves.", "Export it first. The file takes about a minute to make and lands in <code>exports/</code>."],
  ],
}
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const para = (p) => (Array.isArray(p) ? `<ul>${p.map((l) => `<li>${l}</li>`).join("")}</ul>` : `<p>${p}</p>`)
const call = (v, tone, long, body) => {
  const text = body || TEXT[tone][long ? 1 : 0]
  if (v === "E") {
    const [first, ...rest] = text
    return `<aside class="co ${tone}">${svg(ICON[tone])}<div class="bd"><p><span class="run">${cap(tone)}.</span> ${first}</p>${rest.map(para).join("")}</div></aside>`
  }
  return `<aside class="co ${tone}"><p class="lb">${svg(ICON[tone])}${cap(tone)}</p><div class="bd">${text.map(para).join("")}</div></aside>`
}
const ask = (q, ops) => `<section class="ask"><p class="k">${svg(ASK, 14)}Question for you</p><p class="q">${q}</p>${ops.map((o, i) => `<div class="op"><i></i>${o}${i ? "" : "<em>Recommended</em>"}</div>`).join("")}</section>`
const blk = (h, ...inner) => `<section class="blk"><h3>${h}</h3>${inner.join("")}</section>`

const page = (v, kind) => `<div class="ui frame ${kind} v-${v}"><div class="top"><div class="bar">${svg('<path d="m15 5-7 7 7 7"/>', 18)}<span class="st"><i></i>Waiting on you</span><span>${svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 20)}</span></div><h2>Kiln schedule for spring</h2><p>Two questions left before the new times go out.</p></div><div class="sheet">
${blk("Kiln 2 is out until it is checked", "<p>Three firings ran hotter than planned. The other kiln has room for all of this week’s work.</p>", call(v, "warning", 1))}
${ask("Which day should the first glaze firing run?", ["Thursday", "Saturday morning"])}
${blk("What members will see", "<p>The booking page shows both kilns on one calendar.</p>", call(v, "note", 0), "<p>Each load lists who is in it and how full the shelves are.</p>", call(v, "tip", 1))}
${call(v, "important", 0)}
${ask("May the agent clear the old calendar?", ["Yes, after an export", "No, keep it"])}
${call(v, "caution", 1)}
</div></div>`

const TONES = Object.keys(TEXT)
const tones = (v, kind) => `<div class="ui tones ${kind} v-${v}">${TONES.map((t) => call(v, t, 0) + call(v, t, 1)).join("")}</div>`
const NAMES = { 0: "Today", A: "Soft box", B: "Fine outline", C: "Square bar", D: "Bar inside", E: "Open text" }
const IDS = Object.keys(NAMES)
const compare = () => `<div class="ui cmp">${IDS.map((v) => `<div class="c v-${v}"><p class="n">${v === "0" ? "" : `<b>${v}</b>`}${NAMES[v]}</p>${call(v, "warning", 0, [TEXT.warning[1][0]])}${call(v, "note", 0)}${call(v, "important", 0)}<section class="ask"><p class="k">${svg(ASK, 14)}Question for you</p><p class="q">Which day should the first glaze firing run?</p></section></div>`).join("")}</div>`
const marks = () => `<div class="ui marks">${IDS.map((v) => `<div class="v-${v}"><p class="m">${v === "0" ? "" : `${v}. `}${NAMES[v]}</p><div class="chg">${call(v, "important", 0)}</div></div>`).join("")}</div>`

const DRAW = { compare, marks, desk: (v) => page(v, "desk"), phone: (v) => page(v, "phone"), wide: (v) => tones(v, "w"), narrow: (v) => tones(v, "n") }
const CAPTION = {
  desk: "Web, desktop", phone: "iPhone width",
  wide: "Every tone, short and long, desktop", narrow: "Every tone, iPhone width",
}
for (const el of document.querySelectorAll("[data-f]")) {
  el.innerHTML = el.dataset.f.split(" ").map((key) => {
    const [name, v] = key.split("-")
    return `<figure><div data-shot="${key}">${DRAW[name](v)}</div>${CAPTION[name] ? `<figcaption>${CAPTION[name]}</figcaption>` : ""}</figure>`
  }).join("")
}
