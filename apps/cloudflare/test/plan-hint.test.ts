// The hosted server gives the plan hint on a page write, the same as the local one.
import { expect, test } from "vitest"
import { agentToken, mcpClient } from "./support.ts"

type Text = { content: { type: string; text?: string }[]; isError?: boolean }

test("a hosted put_block reply carries the plan hint once", { timeout: 30_000 }, async () => {
  const { token } = await agentToken()
  const { client } = await mcpClient(token)
  const call = async (name: string, args: Record<string, unknown>) => {
    const result = (await client.callTool({ name, arguments: args })) as Text
    expect(result.isError, `${name}: ${result.content[0]?.text}`).toBeFalsy()
    return result.content[0]?.text ?? ""
  }
  const hint = "Set a goal and milestones with set_state, or ignore this."
  await call("create_thread", { id: "hosted-plan", title: "Hosted plan" })
  const work = `<WorkInProgress title="Reading logs">\nTwo are in.\n</WorkInProgress>`
  expect(await call("put_block", { thread: "hosted-plan", id: "progress", mdx: work })).toContain(
    hint,
  )
  expect(
    await call("put_block", { thread: "hosted-plan", id: "progress", mdx: "Done." }),
  ).not.toContain(hint)
})
