// The OpenCode host loads this folder alone, and refuses any import that resolves outside it. This
// test reads every source file under src/ and checks each import, including type-only ones, since
// a host or bundler may still resolve them. Bare package names pass only when the host supplies them.
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const hostProvided = new Set(["@opencode/plugin", "@opencode/ui"])

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx|js|mjs|cjs)$/.test(entry.name) ? [path] : []
  })
}

// Removes block comments and whole-line comments, so a commented-out import does not count.
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
}

function specifiers(text: string): string[] {
  const patterns = [
    // import x from "m", import type { T } from "m", import "m", export { a } from "m"
    /\b(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?\sfrom\s*)?["']([^"']+)["']/g,
    // require("m"), import("m")
    /\b(?:require|import)\s*\(\s*["']([^"']+)["']\s*\)/g,
  ]
  return patterns.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => match[1]))
}

function problemsIn(file: string): string[] {
  const shown = relative(root, file)
  return specifiers(withoutComments(readFileSync(file, "utf8"))).flatMap((spec) => {
    if (!spec.startsWith(".") && !spec.startsWith("/")) {
      return hostProvided.has(spec)
        ? []
        : [`${shown} imports the package "${spec}", which the host does not provide`]
    }
    const target = resolve(dirname(file), spec)
    const inside = relative(root, target)
    if (isAbsolute(inside) || inside === ".." || inside.startsWith(`..${sep}`)) {
      return [`${shown} imports "${spec}", which leaves the plugin folder`]
    }
    return existsSync(target) ? [] : [`${shown} imports "${spec}", which does not exist`]
  })
}

test("every import under src/ stays inside the plugin folder", () => {
  const files = sourceFiles(join(root, "src"))
  assert.ok(files.length > 0, "no source files found under src/")
  assert.deepEqual(files.flatMap(problemsIn), [])
})

test("the manifest entry is a file inside the plugin folder", () => {
  const manifest = readFileSync(join(root, "plugin.toml"), "utf8")
  const entry = manifest.match(/^entry\s*=\s*"([^"]+)"/m)?.[1]
  assert.ok(entry, "plugin.toml has no entry")
  assert.ok(existsSync(join(root, entry)), `entry ${entry} does not exist`)
})
