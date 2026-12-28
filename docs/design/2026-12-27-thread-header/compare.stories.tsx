import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Current, OneLine, RingBar, TitleBar, Tray } from "./layouts"
import { finished, waiting } from "./threads"

export default page(
  "Thread header/Compare",
  section(
    "At rest, with a question waiting",
    { id: "rest", size: phone },
    row(
      frame(() => <Current t={waiting} address="buildbox.example.net:8787" />, {
        id: "now",
        title: "N1 · Now",
      }),
      frame(() => <OneLine t={waiting} />, { id: "a", title: "A · One line" }),
      frame(() => <TitleBar t={waiting} />, { id: "b", title: "B · Title in the bar" }),
      frame(() => <RingBar t={waiting} />, { id: "c", title: "C · Ring in the bar" }),
      frame(() => <Tray t={waiting} />, { id: "d", title: "D · Tray at the bottom" }),
    ),
  ),
  section(
    "Now, other states",
    { id: "now-states" },
    row(
      { size: phone },
      frame(() => <Current t={waiting} scrolled />, { id: "now-scrolled", title: "N2 · Scrolled" }),
      frame(() => <Current t={waiting} open />, { id: "now-open", title: "N3 · Opened" }),
      frame(() => <Current t={finished} />, { id: "now-finished", title: "N4 · Finished" }),
      frame(() => <Current t={waiting} pad="tall" />, {
        id: "now-mini",
        title: "N5 · iPad mini",
        size: [744, 1133],
      }),
    ),
  ),
)
