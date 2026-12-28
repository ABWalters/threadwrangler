import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Screen, Targets } from "./Screen"

const LONG =
  "Show the date it was paused. After a week the tiles may be old, so ask before going on, and say how much is left to download."

export default page(
  "Comment box/Now",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <Screen look="now" />, { id: "empty", title: "N1 · Empty" }),
      frame(() => <Screen look="now" text="Say how long it waits" />, {
        id: "typing",
        title: "N2 · Typing",
      }),
      frame(() => <Screen look="now" target="item" text={LONG} />, {
        id: "lines",
        title: "N3 · Several lines",
      }),
      frame(() => <Screen look="now" target="picture" text="Like this one" pictures={1} />, {
        id: "picture",
        title: "N4 · With a picture",
      }),
      frame(() => <Screen look="now" target="question" mode="recording" />, {
        id: "recording",
        title: "N5 · Recording",
      }),
      frame(
        () => <Screen look="now" target="code" text="Start at two seconds, not one." editing />,
        { id: "editing", title: "N6 · Editing a comment" },
      ),
    ),
  ),
  section(
    "Targets and iPad",
    { id: "more" },
    row(
      frame(() => <Targets look="now" />, {
        id: "targets",
        title: "N7 · Every kind of target",
        size: [390, 1140],
      }),
      frame(() => <Screen look="now" pad target="heading" text="Say how long it waits" />, {
        id: "mini",
        title: "N8 · iPad mini",
        size: [744, 1133],
      }),
    ),
  ),
)
