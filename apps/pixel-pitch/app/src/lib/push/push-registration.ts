import type { PushPermission } from '@ld/native/push'
import { isNativePlatform } from '@ld/native'
import { createPushRegistration } from '@ld/native/push-registration'
import { getApi } from '@/lib/api/client'
import { appMeta } from '../../../app.meta'

/** The player's switch for crew news on this phone. On until they turn it off. */
const KEY = 'pp-crew-alerts'

export function crewAlertsOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  }
  catch {
    return true
  }
}

function saveCrewAlerts(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  }
  catch {
    // Not saved: the next launch registers the phone again, which the player can switch off again.
  }
}

/**
 * Remote push, for what other players do to the player's crew (asking to join, letting them in, promoting or
 * removing them). Off until `capabilities.push` is on in app.meta.ts, with the Firebase setup in
 * docs/native-release.md. `@ld/native/push` is loaded only when it is on, so a build without push never bundles it.
 * While the player has crew news off, the phone is not registered again at launch or when its token changes.
 */
const push = createPushRegistration({
  available: Boolean((appMeta.capabilities as { push?: boolean }).push) && isNativePlatform() && import.meta.env.VITE_DATA_MODE === 'live',
  register: device => getApi().push.register({ ...device, appVersion: import.meta.env.VITE_APP_VERSION }),
  unregister: token => getApi().push.unregister(token),
  wanted: crewAlertsOn,
})

export const pushAvailable = push.available
export const checkCrewAlerts = push.check
/** Call before signing out, while the session still exists, so this phone stops getting the account's pushes. */
export const forgetPushDevice = push.forget
/** For the app's lifetime: keeps the api's token current and opens a tapped push's `data.path`. */
export const startPushRuntime = push.start

/** Turns crew news on: asks the phone (once) and registers it with the api. */
export async function enableCrewAlerts(): Promise<PushPermission> {
  if (!push.available)
    return 'unsupported'
  saveCrewAlerts(true)
  return push.enable()
}

/** Turns crew news off on this phone: the api forgets it, and the next launch does not register it again. */
export async function disableCrewAlerts() {
  saveCrewAlerts(false)
  await forgetPushDevice()
}

export function sendTestPush() {
  return getApi().push.sendTest()
}
