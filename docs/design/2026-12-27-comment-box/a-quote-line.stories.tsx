import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Screen, Targets } from "./Screen"

const LONG =
  "Show the date it was paused. After a week the tiles may be old, so ask before going on, and say how much is left to download."

export default page(
  "Comment box/A · Quote line",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <Screen look="line" />, { id: "empty", title: "A1 · Empty" }),
      frame(() => <Screen look="line" text="Say how long it waits" />, {
        id: "typing",
        title: "A2 · Typing",
      }),
      frame(() => <Screen look="line" target="item" text={LONG} />, {
        id: "lines",
        title: "A3 · Several lines",
      }),
      frame(() => <Screen look="line" target="picture" text="Like this one" pictures={1} />, {
        id: "picture",
        title: "A4 · With a picture",
      }),
      frame(() => <Screen look="line" target="question" mode="recording" />, {
        id: "recording",
        title: "A5 · Recording",
      }),
      frame(
        () => <Screen look="line" target="code" text="Start at two seconds, not one." editing />,
        { id: "editing", title: "A6 · Editing a comment" },
      ),
      frame(() => <Screen look="line" text="Say how long it waits" away />, {
        id: "away",
        title: "A7 · Scrolled away",
      }),
      frame(() => <Screen look="line" target="block" added="spoken" />, {
        id: "spoken",
        title: "A8 · Spoken, after Add",
      }),
    ),
  ),
  section(
    "Targets and iPad",
    { id: "more" },
    row(
      frame(() => <Targets look="line" />, {
        id: "targets",
        title: "A9 · Every kind of target",
        size: [390, 1010],
      }),
      frame(() => <Screen look="line" pad target="heading" text="Say how long it waits" />, {
        id: "mini",
        title: "A10 · iPad mini",
        size: [744, 1133],
      }),
    ),
  ),
)
