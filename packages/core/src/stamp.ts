// The hand-drawn underlines that play once: under "Sent." when a held send is seen in this page, and
// under "Finished." once per finish in this tab. The sets live in memory only, so a reload (or a
// later visit) shows the word plain. Web and iPhone share them.

const held = new Set<string>()
const stamped = new Set<string>()
const finishes = new Set<string>()

// Records that a send was seen held here.
export function markHeld(id: string): void {
  held.add(id)
}

// True once for a send that was held in this page and has not been stamped yet.
export function takeStamp(ids: string[]): boolean {
  const id = ids.find((i) => held.has(i) && !stamped.has(i))
  if (!id) return false
  stamped.add(id)
  return true
}

// True once for each finish (the key names the thread and when it finished).
export function takeFinishStamp(key: string): boolean {
  if (finishes.has(key)) return false
  finishes.add(key)
  return true
}
