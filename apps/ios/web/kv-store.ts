// Web stand-in for expo-sqlite/kv-store: the same synchronous key-value calls over localStorage.
// The real module is SQLite over WebAssembly, which the test view does not need.
const Storage = {
  getItemSync: (key: string): string | null => localStorage.getItem(key),
  setItemSync: (key: string, value: string): void => localStorage.setItem(key, value),
  removeItemSync: (key: string): void => localStorage.removeItem(key),
  getAllKeysSync: (): string[] => Object.keys(localStorage),
}

export default Storage
