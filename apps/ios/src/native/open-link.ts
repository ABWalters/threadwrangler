// Every link that leaves the app opens through `openLink`. Which browser it uses is a setting that
// belongs to this device.
import * as Linking from "expo-linking"
import * as WebBrowser from "expo-web-browser"
import { openWith } from "../logic/open-with.ts"
import { deviceStorage } from "./storage.ts"

const DEFAULT_BROWSER = "link-default-browser"

// Off unless this device chose the default browser.
export const readDefaultBrowser = (): boolean => deviceStorage.get(DEFAULT_BROWSER) === "on"

export function writeDefaultBrowser(on: boolean): void {
  deviceStorage.set(DEFAULT_BROWSER, on ? "on" : "")
}

export function openLink(url: string): Promise<unknown> {
  return openWith(url, readDefaultBrowser()) === "system"
    ? Linking.openURL(url)
    : WebBrowser.openBrowserAsync(url)
}
