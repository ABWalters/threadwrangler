import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import { Screen } from "./Screen"

const LONG =
  "Show the date it was paused. After a week the tiles may be old, so ask before going on, and say how much is left to download."

export default page(
  "Comment box/D · In the page",
  section(
    "iPhone",
    { id: "iphone", size: phone },
    row(
      frame(() => <Screen look="place" />, { id: "empty", title: "D1 · Empty" }),
      frame(() => <Screen look="place" text="Say how long it waits" />, {
        id: "typing",
        title: "D2 · Typing",
      }),
      frame(() => <Screen look="place" target="item" text={LONG} />, {
        id: "lines",
        title: "D3 · Several lines",
      }),
      frame(() => <Screen look="place" target="picture" text="Like this one" pictures={1} />, {
        id: "picture",
        title: "D4 · With a picture",
      }),
      frame(() => <Screen look="place" target="question" mode="recording" />, {
        id: "recording",
        title: "D5 · Recording",
      }),
      frame(
        () => <Screen look="place" target="code" text="Start at two seconds, not one." editing />,
        { id: "editing", title: "D6 · Editing a comment" },
      ),
      frame(() => <Screen look="place" text="Say how long it waits" away />, {
        id: "away",
        title: "D7 · Scrolled away",
      }),
    ),
  ),
  section(
    "Targets and iPad",
    { id: "more" },
    row(
      frame(() => <Screen look="place" target="block" text="Say how long it waits" />, {
        id: "targets",
        title: "D8 · A whole block",
        size: phone,
      }),
      frame(() => <Screen look="place" pad target="heading" text="Say how long it waits" />, {
        id: "mini",
        title: "D9 · iPad mini",
        size: [744, 1133],
      }),
    ),
  ),
)
