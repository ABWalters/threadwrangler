// Voice to text and the agents' timings: kept by the hub, the same on every device.
import type { SettingsPatch, SettingsResponse } from "@threadwrangler/contract"
import {
  NUDGE_CHOICES,
  sayLanguages,
  sayTidyDays,
  sayTidyHours,
  TIDY_NUDGE_CHOICES,
  TIDY_SILENT_CHOICES,
  TIDY_UNREAD_CHOICES,
  UNDO_CHOICES,
} from "@threadwrangler/core"
import { Alert, Linking } from "react-native"
import { PickRow, Row, Section } from "./pieces.tsx"
import type { Device } from "./useDevice.ts"

const KEY = { saved: "Set", server: "Set on the server", none: "Not set" }
const MIC = { granted: "Allowed by iOS", denied: "Blocked", undetermined: "Not asked yet" }
// The menu's last model: a name typed in, not saved until it is given.
const OTHER = "__other__"

export function SharedSections(props: {
  data: SettingsResponse
  device: Device
  name: string
  off: boolean
  save: (patch: SettingsPatch) => Promise<boolean>
  openKey: () => void
  openLanguages: () => void
  askMic: () => void
}) {
  const { data, device, save } = props
  const { settings, voiceKey } = data
  const model = (picked: string) => {
    if (picked !== OTHER) return void save({ model: picked })
    Alert.prompt("Model", "Type its name as OpenAI writes it.", (name) => {
      if (name.trim()) void save({ model: name.trim() })
    })
  }
  const models: [string, string][] = [
    [`${data.defaultModel} (the server’s default)`, data.defaultModel],
    ...(settings.model !== data.defaultModel
      ? [[settings.model, settings.model] as [string, string]]
      : []),
    ["Another model…", OTHER],
  ]
  // A menu of a setting's few values: the values are saved as they are picked.
  const pick = <V extends number>(
    label: string,
    key: "nudgeMinutes" | "undoSeconds" | "tidyUnreadDays" | "tidyNudgeHours" | "tidySilentDays",
    list: readonly V[],
    say: (n: V) => string,
    current: V,
    note?: string,
  ) => (
    <PickRow
      label={label}
      {...(note ? { note } : {})}
      value={current}
      items={list.map((n): [string, V] => [say(n), n])}
      onChange={(n) => void save({ [key]: n })}
    />
  )
  return (
    <>
      <Section title="Voice" note="to text" off={props.off}>
        <Row
          label="OpenAI key"
          {...(voiceKey.changedAt
            ? {
                note: `Changed ${new Date(voiceKey.changedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                })}`,
              }
            : {})}
          value={KEY[voiceKey.source]}
          onPress={props.openKey}
        />
        <Row
          label="Languages you speak"
          value={sayLanguages(settings.languages)}
          onPress={props.openLanguages}
        />
        <PickRow label="Model" value={settings.model} items={models} onChange={model} />
        <Row
          label="Microphone"
          note={`${props.name} permission`}
          value={MIC[device.mic]}
          {...(device.mic === "granted"
            ? {}
            : {
                onPress: device.mic === "denied" ? () => void Linking.openSettings() : props.askMic,
              })}
        />
      </Section>
      <Section title="Tidy up" off={props.off}>
        <Row
          label="Archive finished ones I have read"
          note="When you leave the page"
          value={settings.tidyRead ? "On" : "Off"}
          onPress={() => void save({ tidyRead: !settings.tidyRead })}
        />
        {pick(
          "Archive unread finished ones after",
          "tidyUnreadDays",
          TIDY_UNREAD_CHOICES,
          sayTidyDays,
          settings.tidyUnreadDays,
        )}
        {pick(
          "Nudge a quiet agent after",
          "tidyNudgeHours",
          TIDY_NUDGE_CHOICES,
          sayTidyHours,
          settings.tidyNudgeHours,
          "At most twice, never while quiet",
        )}
        {pick(
          "Archive a silent one after",
          "tidySilentDays",
          TIDY_SILENT_CHOICES,
          sayTidyDays,
          settings.tidySilentDays,
          "Since the last nudge, or a gone session",
        )}
      </Section>
      <Section title="Agents" off={props.off}>
        {pick(
          "Offer a nudge after",
          "nudgeMinutes",
          NUDGE_CHOICES,
          (m) => `${m} minutes`,
          settings.nudgeMinutes,
          "When an agent has gone quiet",
        )}
        {pick(
          "Undo a send for",
          "undoSeconds",
          UNDO_CHOICES,
          (s) => `${s} seconds`,
          settings.undoSeconds,
          "Before the agent gets it",
        )}
      </Section>
    </>
  )
}
