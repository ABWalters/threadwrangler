import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Screen, Targets } from "./Screen"

const LONG =
  "Show the date it was paused. After a week the tiles may be old, so ask before going on, and say how much is left to download."

export default page(
  "Comment box/C · Placeholder",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <Screen look="ghost" />, { id: "empty", title: "C1 · Empty" }),
      frame(() => <Screen look="ghost" text="Say how long it waits" />, {
        id: "typing",
        title: "C2 · Typing",
      }),
      frame(() => <Screen look="ghost" target="item" text={LONG} />, {
        id: "lines",
        title: "C3 · Several lines",
      }),
      frame(() => <Screen look="ghost" target="picture" text="Like this one" pictures={1} />, {
        id: "picture",
        title: "C4 · With a picture",
      }),
      frame(() => <Screen look="ghost" target="question" mode="recording" />, {
        id: "recording",
        title: "C5 · Recording",
      }),
      frame(
        () => <Screen look="ghost" target="code" text="Start at two seconds, not one." editing />,
        { id: "editing", title: "C6 · Editing a comment" },
      ),
      frame(() => <Screen look="ghost" text="Say how long it waits" away />, {
        id: "away",
        title: "C7 · Scrolled away",
      }),
    ),
  ),
  section(
    "Targets and iPad",
    { id: "more" },
    row(
      frame(() => <Targets look="ghost" />, {
        id: "targets",
        title: "C8 · Every kind of target",
        size: [390, 1010],
      }),
      frame(() => <Screen look="ghost" pad target="heading" text="Say how long it waits" />, {
        id: "mini",
        title: "C9 · iPad mini",
        size: [744, 1133],
      }),
    ),
  ),
)
