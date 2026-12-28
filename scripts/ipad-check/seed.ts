// Seeds an empty root with one invented thread for the iPad screenshot check. Run it before the
// server starts: it writes the same store the server reads, with no agent and no wake.
import { Hub } from "../../src/hub/hub.ts"
import type { Waker } from "../../src/hub/wake.ts"
import { Store } from "../../src/store/store.ts"

const root = process.argv[2]
if (!root) {
  console.error("usage: seed.ts <root>")
  process.exit(2)
}

const wake: Waker = async () => ({ delivered: false })
const hub = new Hub(new Store(root), wake, { wakeFallback: false })

hub.create({ title: "Plan the spring picnic", id: "picnic", owner: "owner" })
hub.putBlock(
  "picnic",
  "pick-park",
  `<Ask question="Which park?"><Option id="riverside">Riverside</Option><Option id="hilltop">Hilltop</Option></Ask>`,
)
hub.putBlock("picnic", "notes", "Bring blankets and a lemon cake. Ask Sam about the speaker.")
console.log(`seeded ${root}`)
