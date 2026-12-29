// This device alone: whether it gets notifications, from any server.
import { Section, SwitchRow } from "./pieces.tsx"
import type { Device } from "./useDevice.ts"

const PERMISSION = {
  granted: "Allowed by iOS",
  denied: "Blocked in iOS Settings",
  undetermined: "iOS has not asked you yet",
}

export const notifying = (device: Device) => device.push === "granted" && !device.off

export function DeviceSection(props: {
  device: Device
  name: string
  set: (on: boolean) => void
  native: boolean
  setNative: (on: boolean) => void
  defaultBrowser: boolean
  setDefaultBrowser: (on: boolean) => void
}) {
  const { device } = props
  return (
    <>
      <Section title={`This ${props.name}`}>
        <SwitchRow
          label="Notifications"
          note={PERMISSION[device.push]}
          on={notifying(device)}
          disabled={device.push === "denied"}
          onChange={props.set}
        />
      </Section>
      <Section title="Pages">
        <SwitchRow
          label="Native page"
          note="Draws a thread without a web view. Turn off to use the web page instead."
          on={props.native}
          onChange={props.setNative}
        />
      </Section>
      <Section title="Links">
        <SwitchRow
          label="Open in default browser"
          note="Off opens links in a panel inside the app. On opens them in your default browser."
          on={props.defaultBrowser}
          onChange={props.setDefaultBrowser}
        />
      </Section>
    </>
  )
}
