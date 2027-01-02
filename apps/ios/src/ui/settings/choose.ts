// Native choice sheets: for the places a menu cannot hang (a swipe, the iPad list, a picker row).
import { ActionSheetIOS } from "react-native"

// A label and what picking it does. The same list drives a native menu and a sheet.
export type Choice = [string, () => void]

export function choose(title: string | undefined, choices: Choice[], message?: string): void {
  ActionSheetIOS.showActionSheetWithOptions(
    {
      ...(title ? { title } : {}),
      ...(message ? { message } : {}),
      options: [...choices.map(([label]) => label), "Cancel"],
      cancelButtonIndex: choices.length,
    },
    (index) => choices[index]?.[1](),
  )
}
