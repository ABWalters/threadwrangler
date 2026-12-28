// Serves the local server over https on loopback for the iPad check. The app takes only https
// addresses, so this terminates TLS with a throwaway certificate and forwards every request.
// Usage: tls-front.ts <cert.pem> <key.pem> <listen port> <target origin>
import { readFileSync } from "node:fs"

const [certFile, keyFile, port, target] = process.argv.slice(2)
if (!certFile || !keyFile || !port || !target) {
  console.error("usage: tls-front.ts <cert.pem> <key.pem> <listen port> <target origin>")
  process.exit(2)
}

Bun.serve({
  hostname: "127.0.0.1",
  port: Number(port),
  tls: { cert: readFileSync(certFile), key: readFileSync(keyFile) },
  fetch(req) {
    const url = new URL(req.url)
    // Drop Host so the upstream sees its own name, not this front's.
    const headers = new Headers(req.headers)
    headers.delete("host")
    const body = req.method === "GET" || req.method === "HEAD" ? undefined : req.body
    return fetch(new URL(url.pathname + url.search, target), {
      method: req.method,
      headers,
      body,
      redirect: "manual",
    })
  },
})
console.log(`https front on 127.0.0.1:${port} -> ${target}`)
