import type { PushRegistration } from '@ld/native/push-registration'
import { isNativePlatform } from '@ld/native'
import { createPushRegistration } from '@ld/native/push-registration'
import { appMeta } from '../../config/client'
import { getApi } from '../api/client'

/**
 * Remote push, wired to the backend. Off until `capabilities.push` is on in the app's app.meta.ts (see
 * docs/native-release.md for the Firebase setup). `@ld/native/push` is loaded only when it is on, so an app without push
 * never bundles it. Made on first use, because each sport's app passes its meta to `startClient` after modules load.
 */
let registration: PushRegistration | null = null

function push(): PushRegistration {
  registration ??= createPushRegistration({
    available: Boolean(appMeta().capabilities.push) && isNativePlatform() && import.meta.env.VITE_DATA_MODE === 'live',
    register: device => getApi().push.register({ ...device, appVersion: import.meta.env.VITE_APP_VERSION }),
    unregister: token => getApi().push.unregister(token),
  })
  return registration
}

export const pushAvailable = () => push().available
/** Asks for permission (once; explain why first) and registers this device with the api. */
export const enablePushNotifications = () => push().enable()
export const checkPushNotifications = () => push().check()
/** Call before signing out, while the session still exists, so this phone stops getting the account's pushes. */
export const forgetPushDevice = () => push().forget()
/** For the app's lifetime: keeps the api's token current and opens a tapped push's `data.path`. */
export const startPushRuntime = (navigate: (path: string) => void) => push().start(navigate)

export function sendTestPush() {
  return getApi().push.sendTest()
}
