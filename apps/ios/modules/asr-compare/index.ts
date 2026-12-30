// The speech test's native half: one recording, read by TinyASR and by Apple's on-device speech.
import { requireOptionalNativeModule } from "expo"

export type Language = "en" | "de"
export type Transcript = { text: string; loadMs: number; runMs: number }

type AsrCompare = {
  tinyAsr(uri: string, language: Language): Promise<Transcript>
  apple(uri: string, language: Language): Promise<Transcript>
}

// Null in Expo Go, which has only Expo's own native code.
export const asrCompare = requireOptionalNativeModule<AsrCompare>("AsrCompare")
