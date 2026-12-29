// A thread page's text keeps to a centred column; its backgrounds run the full width around it.
import { INSET, IS_PAD } from "../ui/theme.ts"

export const column = {
  width: "100%",
  maxWidth: 720,
  alignSelf: "center",
  paddingHorizontal: INSET,
} as const

// The tint left beside the sheet, so its corners and shadow show. A phone has no width to spare.
export const SHEET_GAP = IS_PAD ? 12 : 0
