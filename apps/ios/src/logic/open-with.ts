// Where a link outside the app opens: in the app's browser panel, or in the device's default
// browser. mailto: always goes to the system, so Mail opens as before.
export type OpenWith = "panel" | "system"

export function openWith(url: string, defaultBrowser: boolean): OpenWith {
  if (url.startsWith("mailto:") || defaultBrowser) return "system"
  return "panel"
}
