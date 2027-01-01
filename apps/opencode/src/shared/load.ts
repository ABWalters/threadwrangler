// One read of the viewer's home page, turned into the pill's state. Never throws: a failed read is
// an empty state with a short error, so the pill hides and the command still opens the viewer.
import { type NeedYou, NONE, needYouFrom } from "./need-you.ts"
import { homeUrl, requestHeaders } from "./viewer.ts"

export type HttpAnswer = { ok: boolean; status: number; json?: unknown }
export type Get = (url: string, headers: Record<string, string>) => Promise<HttpAnswer>

export async function loadNeedYou(base: string, token: string | null, get: Get): Promise<NeedYou> {
  try {
    const answer = await get(homeUrl(base), requestHeaders(token))
    if (!answer.ok) {
      return { ...NONE, error: `Threadwrangler answered ${answer.status}` }
    }
    return needYouFrom(answer.json)
  } catch {
    return { ...NONE, error: "Threadwrangler is unreachable" }
  }
}
