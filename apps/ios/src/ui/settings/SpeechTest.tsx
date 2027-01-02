// A test screen: record once, then compare what TinyASR and Apple's on-device speech make of it.
// Nothing leaves the device, and voice notes do not go through here.
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio"
import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { asrCompare, type Language, type Transcript } from "../../../modules/asr-compare/index.ts"
import { Button, T } from "../kit.tsx"
import { color, font, pt } from "../theme.ts"
import { CheckRow, Section } from "./pieces.tsx"

const OPTIONS = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1 }

type Result = Transcript | { error: string } | "working" | null

const said = (error: unknown) => (error instanceof Error ? error.message : String(error))
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`

export function SpeechTest() {
  const recorder = useAudioRecorder(OPTIONS)
  const { isRecording, durationMillis } = useAudioRecorderState(recorder, 200)
  const [language, setLanguage] = useState<Language>("en")
  const [length, setLength] = useState(0)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState("")
  const [tiny, setTiny] = useState<Result>(null)
  const [apple, setApple] = useState<Result>(null)

  const start = async () => {
    const permission = await AudioModule.requestRecordingPermissionsAsync()
    if (!permission.granted) return setProblem("The microphone is off for this app.")
    setProblem("")
    setTiny(null)
    setApple(null)
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
    await recorder.prepareToRecordAsync()
    recorder.record()
  }

  // One engine after the other, so neither slows the other's timing.
  const stop = async () => {
    const recorded = durationMillis
    setBusy(true)
    try {
      await recorder.stop()
      await setAudioModeAsync({ allowsRecording: false })
      const uri = recorder.uri
      if (!uri || !asrCompare) return
      setLength(recorded)
      const run = async (engine: "tinyAsr" | "apple", set: (r: Result) => void) => {
        set("working")
        try {
          set((await asrCompare?.[engine](uri, language)) ?? null)
        } catch (error) {
          set({ error: said(error) })
        }
      }
      await run("tinyAsr", setTiny)
      await run("apple", setApple)
    } finally {
      setBusy(false)
    }
  }

  const press = () => {
    void (isRecording ? stop() : start()).catch((error) => setProblem(said(error)))
  }

  return (
    <>
      <Section title="Language">
        {(["en", "de"] as const).map((code) => (
          <CheckRow
            key={code}
            label={code === "en" ? "English" : "German"}
            on={language === code}
            onPress={() => !isRecording && !busy && setLanguage(code)}
          />
        ))}
      </Section>
      <View style={styles.record}>
        <Button
          label={isRecording ? `Stop (${seconds(durationMillis)})` : "Record"}
          onPress={press}
          disabled={busy}
        />
      </View>
      {problem ? <T style={styles.problem}>{problem}</T> : null}
      {length > 0 && <T style={styles.meta}>Recording: {seconds(length)}</T>}
      <View style={styles.columns}>
        <Column title="TinyASR" result={tiny} />
        <Column title="Apple" result={apple} />
      </View>
    </>
  )
}

function Column({ title, result }: { title: string; result: Result }) {
  return (
    <View style={styles.column}>
      <T accessibilityRole="header" style={styles.title}>
        {title}
      </T>
      {result === "working" && <T style={styles.meta}>Working…</T>}
      {result && result !== "working" && "error" in result && (
        <T style={styles.problem}>{result.error}</T>
      )}
      {result && result !== "working" && "text" in result && (
        <>
          <T style={styles.meta}>
            Transcribed in {seconds(result.runMs)}
            {"\n"}Loaded in {seconds(result.loadMs)}
          </T>
          <T selectable>{result.text || "(nothing heard)"}</T>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  record: { marginTop: 24, marginBottom: 12, alignItems: "center" },
  columns: { flexDirection: "row", gap: 14, marginTop: 14 },
  column: { flex: 1, gap: 6 },
  title: { fontFamily: font.serifMedium, fontSize: pt(19) },
  meta: { fontSize: pt(13), color: color.mutedForeground },
  problem: { color: color.destructive },
})
