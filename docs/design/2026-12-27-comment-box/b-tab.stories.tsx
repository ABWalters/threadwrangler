import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Screen, Targets } from "./Screen"

const LONG =
  "Show the date it was paused. After a week the tiles may be old, so ask before going on, and say how much is left to download."

export default page(
  "Comment box/B · Tab",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <Screen look="tab" />, { id: "empty", title: "B1 · Empty" }),
      frame(() => <Screen look="tab" text="Say how long it waits" />, {
        id: "typing",
        title: "B2 · Typing",
      }),
      frame(() => <Screen look="tab" target="item" text={LONG} />, {
        id: "lines",
        title: "B3 · Several lines",
      }),
      frame(() => <Screen look="tab" target="picture" text="Like this one" pictures={1} />, {
        id: "picture",
        title: "B4 · With a picture",
      }),
      frame(() => <Screen look="tab" target="question" mode="recording" />, {
        id: "recording",
        title: "B5 · Recording",
      }),
      frame(
        () => <Screen look="tab" target="code" text="Start at two seconds, not one." editing />,
        { id: "editing", title: "B6 · Editing a comment" },
      ),
      frame(() => <Screen look="tab" text="Say how long it waits" away />, {
        id: "away",
        title: "B7 · Scrolled away",
      }),
    ),
  ),
  section(
    "Targets and iPad",
    { id: "more" },
    row(
      frame(() => <Targets look="tab" />, {
        id: "targets",
        title: "B8 · Every kind of target",
        size: [390, 1010],
      }),
      frame(() => <Screen look="tab" pad target="heading" text="Say how long it waits" />, {
        id: "mini",
        title: "B9 · iPad mini",
        size: [744, 1133],
      }),
    ),
  ),
)
