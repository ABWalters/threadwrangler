// One command for agents: build the app for the web, start a throwaway hub with sample data, and
// screenshot Home, a thread and Settings at iPhone and iPad sizes. Run it from the repo root with
// `pnpm web:shots`.
// Everything runs under a temporary root; the hub started here is the only process it stops.
import { mkdir, mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { chromium } from "playwright-core"
import { HOME_MARKER, SAMPLE_THREADS, THREAD_MARKER } from "./sample-data.ts"

const iosDir = resolve(import.meta.dir, "..")
const repoDir = resolve(iosDir, "../..")
// Under dist/, which apps/ios/.gitignore already ignores. Keeping it out of .gitignore keeps the
// runtime version unchanged (the fingerprint hashes that file).
const outDir = join(iosDir, "dist", "web-shots")

const DEVICES = [
  { name: "iphone", width: 390, height: 844 },
  { name: "ipad", width: 820, height: 1180 },
] as const

// The screens to capture: a route, a name, and text that shows the page has loaded.
const PAGES = (threadId: string) => [
  { name: "home", route: "/", wait: HOME_MARKER },
  { name: "thread", route: `/thread/${threadId}`, wait: THREAD_MARKER },
  { name: "settings", route: "/settings", wait: "Settings" },
]

function run(cmd: string[], cwd: string, log: string): Promise<number> {
  const proc = Bun.spawn(cmd, { cwd, stdout: Bun.file(log), stderr: Bun.file(log) })
  return proc.exited
}

async function freePort(): Promise<number> {
  const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("") })
  const port = probe.port
  probe.stop(true)
  if (port === undefined) throw new Error("no free port for the hub")
  return port
}

async function waitFor(url: string, ms: number): Promise<void> {
  const until = Date.now() + ms
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // The hub is still starting.
    }
    await Bun.sleep(250)
  }
  throw new Error(`the hub did not answer at ${url}`)
}

// Agents write through /mcp; the seed does the same, so sample pages are real pages.
async function call(origin: string, name: string, args: object): Promise<void> {
  const res = await fetch(`${origin}/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args, _meta: {} },
    }),
  })
  const text = await res.text()
  const body = text.startsWith("{")
    ? text
    : (text
        .split("\n")
        .find((l) => l.startsWith("data: "))
        ?.slice(6) ?? "")
  if (!res.ok || body.includes('"isError":true'))
    throw new Error(`${name} failed: ${body.slice(0, 300)}`)
}

async function seed(origin: string): Promise<void> {
  for (const thread of SAMPLE_THREADS) {
    await call(origin, "create_thread", {
      id: thread.id,
      title: thread.title,
      summary: thread.summary,
    })
    await call(origin, "put_blocks", { thread: thread.id, blocks: thread.blocks })
  }
}

async function main(): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "threadwrangler-web-"))
  const dist = join(root, "dist")
  const logs = join(root, "logs")
  await mkdir(logs)
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  let hub: ReturnType<typeof Bun.spawn> | undefined
  let succeeded = false
  try {
    console.log("building the web app ...")
    const exported = await run(
      ["pnpm", "exec", "expo", "export", "--platform", "web", "--output-dir", dist],
      iosDir,
      join(logs, "export.log"),
    )
    if (exported !== 0) throw new Error(`expo export failed; see ${join(logs, "export.log")}`)

    // A hub of its own: its own data, no OpenCode wake, and a HOME that holds none of the user's data.
    hub = Bun.spawn([process.execPath, "src/server/main.ts"], {
      cwd: repoDir,
      stdout: Bun.file(join(logs, "hub.log")),
      stderr: Bun.file(join(logs, "hub.log")),
      env: {
        PATH: process.env.PATH ?? "",
        HOME: root,
        THREADWRANGLER_ROOT: join(root, "data"),
        THREADWRANGLER_HOST: "127.0.0.1",
        THREADWRANGLER_PORT: String(port),
        THREADWRANGLER_PUBLIC_URL: origin,
        THREADWRANGLER_VIEWER: dist,
        THREADWRANGLER_WAKE_FALLBACK: "0",
      },
    })
    await waitFor(origin, 20_000)
    await seed(origin)

    await rm(outDir, { recursive: true, force: true })
    await mkdir(outDir, { recursive: true })
    // The app keeps its server list in the browser's storage, so the first run shows Home directly.
    const saved = JSON.stringify([{ origin, hosted: false }])
    const browser = await chromium.launch()
    const errors: string[] = []
    try {
      for (const device of DEVICES) {
        const context = await browser.newContext({
          viewport: { width: device.width, height: device.height },
          deviceScaleFactor: 2,
          hasTouch: true,
        })
        await context.addInitScript((value: string) => {
          localStorage.setItem("tw-web:secure:hubs", value)
        }, saved)
        for (const shot of PAGES(SAMPLE_THREADS[0]?.id ?? "")) {
          const page = await context.newPage()
          page.on("pageerror", (error) =>
            errors.push(`${device.name} ${shot.name}: ${error.message}`),
          )
          page.on("console", (msg) => {
            if (msg.type() === "error")
              errors.push(`${device.name} ${shot.name} console: ${msg.text()}`)
          })
          await page.goto(origin + shot.route, { waitUntil: "domcontentloaded" })
          await page
            .getByText(shot.wait, { exact: false })
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(async (error: Error) => {
              // Keep the evidence: what the page showed instead.
              const text = ((await page.textContent("body").catch(() => null)) ?? "").slice(0, 400)
              const file = join(outDir, `${shot.name}-${device.name}-missing.png`)
              await page.screenshot({ path: file }).catch(() => {})
              throw new Error(
                `${error.message.split("\n")[0]}; page said: ${JSON.stringify(text)}; ` +
                  `errors: ${JSON.stringify(errors.slice(-5))}`,
              )
            })
          await page.waitForTimeout(400)
          const file = join(outDir, `${shot.name}-${device.name}.png`)
          await page.screenshot({ path: file, animations: "disabled" })
          console.log(`wrote ${file}`)
          await page.close()
        }
        await context.close()
      }
    } finally {
      await browser.close()
    }
    if (errors.length) console.log(`page errors:\n${errors.join("\n")}`)
    console.log(`screenshots in ${outDir} (not an iOS check: see apps/ios/README.md)`)
    succeeded = true
  } finally {
    // Stops only the hub this run started. Logs stay on failure so the cause can be read.
    hub?.kill()
    await hub?.exited
    if (succeeded) await rm(root, { recursive: true, force: true })
    else console.error(`failed; logs kept in ${logs}`)
  }
}

await main()
