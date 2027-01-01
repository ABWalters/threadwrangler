// Web stand-in for expo-notifications. A browser page cannot take the phone's push token, so the
// permission is always "denied" and registering fails with a clear message.
export type PermissionResponse = {
  granted: boolean
  canAskAgain: boolean
  status: "denied"
}

const denied: PermissionResponse = { granted: false, canAskAgain: false, status: "denied" }

export function setNotificationHandler(): void {}

export async function getPermissionsAsync(): Promise<PermissionResponse> {
  return denied
}

export async function requestPermissionsAsync(): Promise<PermissionResponse> {
  return denied
}

export async function getExpoPushTokenAsync(): Promise<never> {
  throw new Error("push notifications are not available in the web test view")
}

export function useLastNotificationResponse(): null {
  return null
}
