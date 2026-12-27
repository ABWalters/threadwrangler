import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { RingBar } from "./layouts"
import { bare, finished, waiting } from "./threads"

const mini: [number, number] = [744, 1133]

export default page(
  "Thread header/C · Ring in the bar",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <RingBar t={waiting} />, { id: "rest", title: "C1 · Question waiting" }),
      frame(() => <RingBar t={waiting} scrolled />, { id: "scrolled", title: "C2 · Scrolled" }),
      frame(() => <RingBar t={waiting} open />, { id: "open", title: "C3 · Opened" }),
      frame(() => <RingBar t={finished} />, { id: "finished", title: "C4 · Finished" }),
      frame(() => <RingBar t={bare} open />, {
        id: "bare",
        title: "C5 · No goal, unnamed server, opened",
      }),
    ),
  ),
  section(
    "iPad mini",
    { id: "ipad", size: mini },
    row(
      frame(() => <RingBar t={waiting} pad="tall" />, { id: "mini", title: "C6 · iPad mini" }),
    ),
  ),
)
