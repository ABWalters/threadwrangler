import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { OneLine } from "./layouts"
import { bare, finished, waiting } from "./threads"

const mini: [number, number] = [744, 1133]

export default page(
  "Thread header/A · One line",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <OneLine t={waiting} />, { id: "rest", title: "A1 · Question waiting" }),
      frame(() => <OneLine t={waiting} scrolled />, { id: "scrolled", title: "A2 · Scrolled" }),
      frame(() => <OneLine t={waiting} open />, { id: "open", title: "A3 · Opened" }),
      frame(() => <OneLine t={finished} />, { id: "finished", title: "A4 · Finished" }),
      frame(() => <OneLine t={bare} open />, {
        id: "bare",
        title: "A5 · No goal, unnamed server, opened",
      }),
    ),
  ),
  section(
    "iPad mini",
    { id: "ipad", size: mini },
    row(
      frame(() => <OneLine t={waiting} pad="tall" />, { id: "mini", title: "A6 · iPad mini" }),
      frame(() => <OneLine t={waiting} pad="wide" />, { id: "mini-wide", title: "A7 · iPad mini on its side", size: [1133, 744] }),
    ),
  ),
)
