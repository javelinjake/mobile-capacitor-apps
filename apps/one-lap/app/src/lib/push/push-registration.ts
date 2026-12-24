import { isNativePlatform } from '@ld/native'
import { createPushRegistration } from '@ld/native/push-registration'
import { getApi } from '@/lib/api/client'
import { appMeta } from '../../../app.meta'

/**
 * Remote push, wired to the backend. Off until `capabilities.push` is on in app.meta.ts (see docs/native-release.md
 * for the Firebase setup). `@ld/native/push` is loaded only when it is on, so an app without push never bundles it.
 */
const push = createPushRegistration({
  available: Boolean((appMeta.capabilities as { push?: boolean }).push) && isNativePlatform() && import.meta.env.VITE_DATA_MODE === 'live',
  register: device => getApi().push.register({ ...device, appVersion: import.meta.env.VITE_APP_VERSION }),
  unregister: token => getApi().push.unregister(token),
})

export const pushAvailable = push.available
/** Asks for permission (once; explain why first) and registers this device with the api. */
export const enablePushNotifications = push.enable
export const checkPushNotifications = push.check
/** Call before signing out, while the session still exists, so this phone stops getting the account's pushes. */
export const forgetPushDevice = push.forget
/** For the app's lifetime: keeps the api's token current and opens a tapped push's `data.path`. */
export const startPushRuntime = push.start

export function sendTestPush() {
  return getApi().push.sendTest()
}
