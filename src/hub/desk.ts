// The local server's side of the desk: requests as files, and the OpenCode chats it can list and
// wake. The rules are in @threadwrangler/rules (desk/).
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs"
import { basename, join } from "node:path"
import {
  type ChatSessions,
  type InboxName,
  type RequestRecord,
  type RequestStore,
  type RootOf,
  type SessionProbe,
  storeUpload,
} from "@threadwrangler/rules"
import { writeAtomic } from "../store/store.ts"
import { saveTo } from "./assets.ts"
import { SessionBook } from "./sessions.ts"
import type { Waker } from "./wake.ts"

// Directories without a page, so the thread listing skips them.
export function fileRequests(root: string): RequestStore {
  const dir = join(root, "_requests")
  const uploads = join(root, "_uploads")
  const listeners = join(root, "_listeners.json")
  mkdirSync(dir, { recursive: true })
  const inboxNames = (): InboxName[] => {
    try {
      return existsSync(listeners)
        ? (JSON.parse(readFileSync(listeners, "utf8")) as InboxName[])
        : []
    } catch {
      console.error("threadwrangler: could not read _listeners.json; starting without it")
      return []
    }
  }
  return {
    all() {
      const found: RequestRecord[] = []
      let names: string[] = []
      try {
        names = readdirSync(dir)
      } catch {
        // The directory is gone (the data root was removed): there are no requests.
      }
      for (const name of names) {
        if (!name.endsWith(".json")) continue
        try {
          found.push(JSON.parse(readFileSync(join(dir, name), "utf8")) as RequestRecord)
        } catch {
          console.error(`threadwrangler: skipping an unreadable request ${name}`)
        }
      }
      return found
    },
    write(record) {
      writeAtomic(join(dir, `${record.id}.json`), `${JSON.stringify(record, null, 2)}\n`)
    },
    inboxNames,
    saveInboxName(name, seenAt) {
      const others = inboxNames().filter((n) => n.name !== name)
      writeAtomic(listeners, `${JSON.stringify([...others, { name, seenAt }])}\n`)
    },
    putUpload: (name, base64) => storeUpload(saveTo(uploads), name, base64),
    uploadPath(name) {
      const path = join(uploads, name)
      return existsSync(path) ? path : undefined
    },
  }
}

const ROOT_RETRY_MS = 60 * 1000

export function openCodeChats(options: {
  root: string
  wake: Waker
  probe: SessionProbe
  roots: RootOf
  now: () => Date
}): ChatSessions {
  const book = new SessionBook(options.root, options.probe, options.now)
  const roots = new Map<string, { root: string; at: number; ok: boolean }>()

  // The main chat a session belongs to; the session itself when OpenCode cannot say.
  const rootOf = async (session: string): Promise<string> => {
    const hit = roots.get(session)
    const now = options.now().getTime()
    if (hit && (hit.ok || now - hit.at < ROOT_RETRY_MS)) return hit.root
    try {
      const root = await options.roots(session)
      roots.set(session, { root, at: now, ok: true })
      return root
    } catch {
      roots.set(session, { root: session, at: now, ok: false })
      return session
    }
  }

  return {
    wake: options.wake,
    seen: (session) => book.seen(session),
    info: async (session) => {
      const probe = await book.info(session)
      return { ...probe, title: probe.title || `session ${session.slice(-6)}` }
    },
    async session(owner) {
      const id = await rootOf(owner)
      const probe = await book.info(id)
      return {
        id,
        title: probe.title || `session ${id.slice(-6)}`,
        project: probe.directory ? basename(probe.directory) : "",
        status: probe.status,
      }
    },
    async list(pages, recipients) {
      const candidates = new Map<string, { threads: number }>()
      const add = async (session: string, threads = 0) => {
        const root = await rootOf(session)
        candidates.set(root, { threads: (candidates.get(root)?.threads ?? 0) + threads })
      }
      for (const page of pages) {
        if (page.owner) await add(page.owner, 1)
        if (page.holder?.session) await add(page.holder.session)
      }
      for (const session of [...book.ids(), ...recipients]) await add(session)
      // Each session's last call is the latest of its own and its subagents'.
      const seen = new Map<string, string | null>()
      for (const session of book.ids()) {
        const root = await rootOf(session)
        const at = book.lastSeen(session)
        if (at && (seen.get(root) ?? "") < at) seen.set(root, at)
      }
      return book.list(
        [...candidates].map(([id, c]) => ({
          id,
          threads: c.threads,
          lastSeen: seen.get(id) ?? null,
        })),
      )
    },
  }
}
