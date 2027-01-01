// Web stand-in for expo-secure-store: the same calls over localStorage. The browser has no keychain,
// so the test view's data is not protected; it holds invented sample data only.
export const AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY = 0

const prefix = "tw-web:secure:"

export async function getItemAsync(key: string): Promise<string | null> {
  return localStorage.getItem(prefix + key)
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  localStorage.setItem(prefix + key, value)
}

export async function deleteItemAsync(key: string): Promise<void> {
  localStorage.removeItem(prefix + key)
}
