import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { TitleBar } from "./layouts"
import { bare, finished, waiting } from "./threads"

const mini: [number, number] = [744, 1133]

export default page(
  "Thread header/B · Title in the bar",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <TitleBar t={waiting} />, { id: "rest", title: "B1 · Question waiting" }),
      frame(() => <TitleBar t={waiting} scrolled />, { id: "scrolled", title: "B2 · Scrolled" }),
      frame(() => <TitleBar t={waiting} open />, { id: "open", title: "B3 · Opened" }),
      frame(() => <TitleBar t={finished} />, { id: "finished", title: "B4 · Finished" }),
      frame(() => <TitleBar t={bare} open />, {
        id: "bare",
        title: "B5 · No goal, unnamed server, opened",
      }),
    ),
  ),
  section(
    "iPad mini",
    { id: "ipad", size: mini },
    row(
      frame(() => <TitleBar t={waiting} pad="tall" />, { id: "mini", title: "B6 · iPad mini" }),
    ),
  ),
)
