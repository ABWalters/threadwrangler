// The previous and next thread around the one shown: the walk (walk.ts) over every server.
import { queueEntries, splitKey, threadKey } from "@threadwrangler/core"
import { useServersHome } from "./servers.tsx"
import { walk } from "./walk.ts"

export function useQueue(server: string, id: string) {
  const state = useServersHome()
  const key = id ? threadKey(server, id) : ""
  const { previous, next } = walk.neighbours(key, queueEntries(state, key))
  const at = (found: string | null) => (found ? splitKey(found) : null)
  return { previous: at(previous), next: at(next) }
}
