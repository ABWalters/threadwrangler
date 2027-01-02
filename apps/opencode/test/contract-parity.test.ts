// The plugin copies the contract's needsYou rule, because the host cannot import it. This test
// checks the copy against the contract for every state and turn, so the two cannot drift apart.
import assert from "node:assert/strict"
import { test } from "node:test"
import {
  needsYou as contractNeedsYou,
  STATES,
  type HomeEntry as WireHomeEntry,
} from "../../../packages/contract/src/types.ts"
import { needsYou } from "../src/shared/need-you.ts"

// Unknown states must agree too: the contract falls through to the turn for them.
const states: string[] = [...STATES, "unknown"]
const turns = ["you", "agent"]

test("the plugin's needsYou matches the contract for every state and turn", () => {
  for (const state of states) {
    for (const turn of turns) {
      const wire = { thread: { state }, turn: { turn } } as unknown as WireHomeEntry
      assert.equal(
        needsYou({ thread: { id: "t", state }, turn: { turn } }),
        contractNeedsYou(wire),
        `state ${state}, turn ${turn}`,
      )
    }
  }
})
