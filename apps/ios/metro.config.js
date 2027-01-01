// The shared contract and core live in the hub's source, outside this package. Their own imports
// resolve from this app's node_modules, so the app builds with only its own install.
const path = require("node:path")
const { getDefaultConfig } = require("expo/metro-config")

const packages = path.resolve(__dirname, "../../packages")
const config = getDefaultConfig(__dirname)
config.watchFolders = [...(config.watchFolders ?? []), packages]

const shared = (name) => path.join(packages, name, "src/index.ts")

// Web only (the test view in web/): native modules with no web build get a stand-in. Native bundles
// never see this table. expo-router is swapped only for the app's own code, not for Expo's internals.
const web = path.join(__dirname, "web")
const srcDir = path.join(__dirname, "src")
const WEB_STAND_INS = {
  "expo-secure-store": "secure-store.ts",
  "expo-sqlite/kv-store": "kv-store.ts",
  "expo-notifications": "notifications.ts",
  "expo-symbols": "symbols.tsx",
  "react-native-webview": "webview.tsx",
  "react-native-keyboard-controller": "keyboard-controller.tsx",
  "@react-native-community/datetimepicker": "datetimepicker.tsx",
}

config.resolver.resolveRequest = (context, name, platform) => {
  const origin = context.originModulePath
  if (platform === "web" && !origin.startsWith(web)) {
    if (WEB_STAND_INS[name])
      return { type: "sourceFile", filePath: path.join(web, WEB_STAND_INS[name]) }
    if (name === "expo-router" && origin.startsWith(srcDir))
      return { type: "sourceFile", filePath: path.join(web, "router.tsx") }
  }
  if (name === "@threadwrangler/contract")
    return { type: "sourceFile", filePath: shared("contract") }
  if (name === "@threadwrangler/core") return { type: "sourceFile", filePath: shared("core") }
  // A diff kept as a file is parsed on screen, as the web page does.
  if (name === "@threadwrangler/pages/code-model") {
    return { type: "sourceFile", filePath: path.join(packages, "pages/src/code-model.ts") }
  }
  const outside = context.originModulePath.startsWith(packages) && !name.startsWith(".")
  const from = outside ? { ...context, originModulePath: __filename } : context
  return from.resolveRequest(from, name, platform)
}

module.exports = config
