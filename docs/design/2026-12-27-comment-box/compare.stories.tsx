import { frame, page, phone, row, section } from "@abwalters/storyboard/react"
import type { Look } from "./concepts"
import { Screen } from "./Screen"

const looks: [Look, string][] = [
  ["now", "Now"],
  ["line", "A · Quote line"],
  ["tab", "B · Tab"],
  ["ghost", "C · Placeholder"],
  ["place", "D · In the page"],
]

export default page(
  "Comment box/Compare",
  section(
    "Empty",
    { id: "empty", size: phone },
    row(
      ...looks.map(([look, title]) =>
        frame(() => <Screen look={look} />, { id: `${look}-empty`, title }),
      ),
    ),
  ),
  section(
    "Typing",
    { id: "typing", size: phone },
    row(
      ...looks.map(([look, title]) =>
        frame(() => <Screen look={look} text="Say how long it waits" />, {
          id: `${look}-typing`,
          title,
        }),
      ),
    ),
  ),
)
