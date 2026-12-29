import { describe, expect, test } from "bun:test"
import { openWith } from "../src/logic/open-with.ts"

describe("where a link opens", () => {
  test("a web link opens in the app's panel by default", () => {
    expect(openWith("https://example.com/a", false)).toBe("panel")
  })
  test("a web link opens in the default browser when the device chose it", () => {
    expect(openWith("https://example.com/a", true)).toBe("system")
  })
  test("mailto always opens in the system, whatever the setting", () => {
    expect(openWith("mailto:a@example.com", false)).toBe("system")
    expect(openWith("mailto:a@example.com", true)).toBe("system")
  })
})
