// The comment box for the page: a card over the keyboard. Its first line names what the comment is
// on (the target's own words, tapped to go there, with a close cross); below it is one row: plus,
// the field, the mic and Add, which shows only once there is something to add. The page shows the
// comments and highlight; the text, pictures and voice are here, over the core.
import type { BoxIcon } from "@threadwrangler/contract"
import { boxLine, type Reply, voiceKeys } from "@threadwrangler/core"
import type { SFSymbol } from "expo-symbols"
import { type ComponentRef, useEffect, useRef, useState } from "react"
import { Pressable, StyleSheet, TextInput, View } from "react-native"
import { keepFocus } from "../logic/keep-focus.ts"
import { useHub, useStore } from "../ui/hub.tsx"
import { Glass, Icon, T } from "../ui/kit.tsx"
import { color, pt } from "../ui/theme.ts"
import { AddPicture, Mic, Pill } from "./bar.tsx"
import { styles as bar } from "./bar-styles.ts"
import { Thumbs } from "./Thumbs.tsx"
import { useDictation } from "./useDictation.ts"
import { Line, VoiceLineRow, VoiceRow } from "./voice-row.tsx"

const MARGIN = 8
// The small symbol for each kind of target, as the web draws its shapes.
const KIND_SYMBOL: Record<BoxIcon, SFSymbol> = {
  text: "text.alignleft",
  heading: "number",
  item: "list.bullet",
  code: "chevron.left.forwardslash.chevron.right",
  picture: "photo",
  block: "rectangle.stack",
  words: "text.cursor",
}
// A touch target of 44 pt that takes no more height than the line it sits on.
const TOUCH = 44
const LINE_OVERLAP = 6

// Rendered with `key={box.key}`: a new target is a new field, which takes the keyboard.
export function CommentCard({ reply, assets }: { reply: Reply; assets: string }) {
  const { card } = reply
  const { hosted } = useHub()
  const state = useStore(card)
  const field = useRef<ComponentRef<typeof TextInput>>(null)
  const caret = useRef<{ start: number; end: number } | null>(null)
  const [first] = useState(() => state.box?.key ?? "")
  const into = useDictation(voiceKeys.comment(reply.thread, first), (words, send) => {
    const at = card.insert(words, send ? null : caret.current)
    caret.current = { start: at, end: at }
    if (send) card.add()
  })
  const [guard] = useState(() => keepFocus(() => field.current?.focus()))
  useEffect(() => {
    // The web view still has the focus of the tap: ask once it has let go.
    const timer = setTimeout(() => field.current?.focus(), 50)
    return () => {
      clearTimeout(timer)
      guard.stop()
    }
  }, [guard])
  const { box } = state
  if (!box) return null
  const voice = into.view(state.undo !== null, "add")
  const word = box.action === "Save" ? "Save" : "Add"
  // Add while speaking: the comment waits on the page, or in the box where the page is the web's.
  const addSpoken = () => {
    if (!reply.addSpoken()) into.dictation.send()
  }
  return (
    <View style={styles.all}>
      <Glass style={[bar.card, styles.card]}>
        <View style={styles.head}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show what this comment is on"
            onPress={card.reveal}
            style={styles.line}
          >
            {box.icon && (
              <Icon name={KIND_SYMBOL[box.icon]} size={13} tint={color.mutedForeground} />
            )}
            <T style={styles.quote} numberOfLines={1}>
              {boxLine(box)}
            </T>
          </Pressable>
          {voice.mode === "idle" && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close the comment box"
              onPress={card.cancel}
              style={styles.close}
            >
              <Icon name="xmark" size={12} tint={color.mutedForeground} />
            </Pressable>
          )}
        </View>
        {voice.line && <VoiceLineRow line={voice.line} onUndo={card.undoDictation} />}
        {!!state.problem && <Line words={state.problem} bad />}
        <Thumbs reply={card} images={state.images} uploads={state.uploads} base={assets} />
        {voice.mode !== "idle" ? (
          <VoiceRow
            into={into}
            mode={voice.mode}
            end={
              voice.mode === "recording" ? (
                <Pill word={word} label={box.action} compact onPress={addSpoken} />
              ) : voice.mode === "kept" ? null : card.ready() ? (
                <Pill word={word} label={box.action} compact onPress={card.add} />
              ) : null
            }
          />
        ) : (
          <View style={bar.row}>
            {!hosted && (
              <AddPicture
                count={state.images.length + state.uploads.length}
                add={card.addPicture}
              />
            )}
            <TextInput
              ref={field}
              autoFocus
              style={bar.field}
              value={state.text}
              onChangeText={card.type}
              onBlur={guard.blurred}
              onSelectionChange={(e) => {
                caret.current = e.nativeEvent.selection
              }}
              placeholder={box.placeholder}
              placeholderTextColor={color.mutedForeground}
              accessibilityLabel={box.placeholder}
              multiline
            />
            {!hosted && <Mic into={into} mic={voice.mic} />}
            {card.ready() && <Pill word={word} label={box.action} compact onPress={card.add} />}
          </View>
        )}
      </Glass>
    </View>
  )
}

const styles = StyleSheet.create({
  all: { paddingHorizontal: MARGIN },
  card: { marginHorizontal: 0, marginTop: MARGIN + 1, marginBottom: MARGIN },
  head: { flexDirection: "row", alignItems: "center", minHeight: 32, paddingLeft: 12 },
  line: { flex: 1, minHeight: 32, flexDirection: "row", alignItems: "center", gap: 6 },
  // Shrinks to the room left by the icon and the cross, and truncates there.
  quote: { flexShrink: 1, minWidth: 0, fontSize: pt(13.5), color: color.mutedForeground },
  // The cross is drawn small; its touch area is 44 pt, overlapping the rows above and below.
  close: {
    width: TOUCH,
    height: TOUCH,
    marginVertical: -LINE_OVERLAP,
    marginRight: 2,
    alignItems: "center",
    justifyContent: "center",
  },
})
