import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Tray } from "./layouts"
import { bare, finished, waiting } from "./threads"

const mini: [number, number] = [744, 1133]

export default page(
  "Thread header/D · Tray at the bottom",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <Tray t={waiting} />, { id: "rest", title: "D1 · Question waiting" }),
      frame(() => <Tray t={waiting} scrolled />, { id: "scrolled", title: "D2 · Scrolled" }),
      frame(() => <Tray t={waiting} open />, { id: "open", title: "D3 · Opened" }),
      frame(() => <Tray t={finished} />, { id: "finished", title: "D4 · Finished" }),
      frame(() => <Tray t={bare} open />, {
        id: "bare",
        title: "D5 · No goal, unnamed server, opened",
      }),
    ),
  ),
  section(
    "iPad mini",
    { id: "ipad", size: mini },
    row(
      frame(() => <Tray t={waiting} pad="tall" />, { id: "mini", title: "D6 · iPad mini" }),
    ),
  ),
)
