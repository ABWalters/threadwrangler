// A thread page's text keeps to a centred column; its backgrounds run the full width around it.
import { INSET } from "../ui/theme.ts"

export const column = {
  width: "100%",
  maxWidth: 720,
  alignSelf: "center",
  paddingHorizontal: INSET,
} as const
