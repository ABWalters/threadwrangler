// The open page's questions, for the list to show under the open row. The page sets them; the
// list reads them. Nothing is set on Home.
import type { AttentionItem } from "@threadwrangler/core"
import { createSignal } from "solid-js"

export type Stop = Pick<AttentionItem, "block" | "question" | "label">

const [stops, setStops] = createSignal<Stop[]>([])
export const deskStops = stops
export const setDeskStops = setStops
