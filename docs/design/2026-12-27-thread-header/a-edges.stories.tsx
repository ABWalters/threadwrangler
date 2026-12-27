import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { OneLine } from "./layouts"
import { waiting } from "./threads"

const mini: [number, number] = [744, 1133]

export default page(
  "Thread header/A · Header set apart",
  section(
    "At rest",
    { id: "rest", size: phone },
    row(
      frame(() => <OneLine t={waiting} edge="space" />, { id: "rest-space", title: "1. Space" }),
      frame(() => <OneLine t={waiting} edge="rule" />, { id: "rest-rule", title: "2. Rule" }),
      frame(() => <OneLine t={waiting} edge="tint" />, { id: "rest-tint", title: "3. Tint" }),
      frame(() => <OneLine t={waiting} edge="sheet" />, { id: "rest-sheet", title: "4. Sheet" }),
      frame(() => <OneLine t={waiting} edge="raised" />, { id: "rest-raised", title: "5. Raised header" }),
    ),
  ),
  section(
    "Scrolled",
    { id: "scrolled", size: phone },
    row(
      frame(() => <OneLine t={waiting} edge="space" scrolled />, { id: "scrolled-space", title: "1. Space" }),
      frame(() => <OneLine t={waiting} edge="rule" scrolled />, { id: "scrolled-rule", title: "2. Rule" }),
      frame(() => <OneLine t={waiting} edge="tint" scrolled />, { id: "scrolled-tint", title: "3. Tint" }),
      frame(() => <OneLine t={waiting} edge="sheet" scrolled />, { id: "scrolled-sheet", title: "4. Sheet" }),
      frame(() => <OneLine t={waiting} edge="raised" scrolled />, { id: "scrolled-raised", title: "5. Raised header" }),
    ),
  ),
  section(
    "Opened",
    { id: "open", size: phone },
    row(
      frame(() => <OneLine t={waiting} edge="space" open />, { id: "open-space", title: "1. Space" }),
      frame(() => <OneLine t={waiting} edge="rule" open />, { id: "open-rule", title: "2. Rule" }),
      frame(() => <OneLine t={waiting} edge="tint" open />, { id: "open-tint", title: "3. Tint" }),
      frame(() => <OneLine t={waiting} edge="sheet" open />, { id: "open-sheet", title: "4. Sheet" }),
      frame(() => <OneLine t={waiting} edge="raised" open />, { id: "open-raised", title: "5. Raised header" }),
    ),
  ),
  section(
    "iPad mini",
    { id: "ipad", size: mini },
    row(
      frame(() => <OneLine t={waiting} edge="space" pad="tall" />, { id: "ipad-space", title: "1. Space" }),
      frame(() => <OneLine t={waiting} edge="rule" pad="tall" />, { id: "ipad-rule", title: "2. Rule" }),
      frame(() => <OneLine t={waiting} edge="tint" pad="tall" />, { id: "ipad-tint", title: "3. Tint" }),
      frame(() => <OneLine t={waiting} edge="sheet" pad="tall" />, { id: "ipad-sheet", title: "4. Sheet" }),
      frame(() => <OneLine t={waiting} edge="raised" pad="tall" />, { id: "ipad-raised", title: "5. Raised header" }),
    ),
  ),
)
