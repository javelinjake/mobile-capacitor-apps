import type { PushPermission } from './push'

/**
 * Remote push wired to an app's backend. `@ld/native/push` (and with it the Firebase plugin) is loaded only when
 * `available` is true, so an app without `capabilities.push` never runs it. This entry itself imports no plugin.
 */
export interface PushRegistrationOptions {
  /** `capabilities.push` is on, the app runs natively, and it talks to a real api. */
  available: boolean
  /** Sends this device's token to the api (`getApi().push.register`). */
  register: (device: { token: string, platform: 'ios' | 'android' }) => Promise<unknown>
  /** Tells the api to forget the token (`getApi().push.unregister`). */
  unregister: (token: string) => Promise<unknown>
  /**
   * Whether the person wants pushes on this phone, for an app with its own switch. While false, rotated tokens are not
   * sent and the launch does not register the phone again. Defaults to always.
   */
  wanted?: () => boolean
}

export interface PushRegistration {
  readonly available: boolean
  /** Asks for permission (once; explain why first) and registers this device with the api. */
  enable: () => Promise<PushPermission>
  check: () => Promise<PushPermission>
  /** Call before signing out, while the session still exists, so this phone stops getting the account's pushes. */
  forget: () => Promise<void>
  /**
   * For the app's lifetime: sends rotated tokens to the api, registers again on launch when already allowed (so a
   * reinstall or a new sign-in on this phone is picked up), and opens `data.path` when a push is tapped. Returns the
   * clean-up.
   */
  start: (navigate: (path: string) => void) => () => void
}

const loadPush = () => import('./push')

/** Only paths inside the app: a push is not allowed to send the app anywhere else. */
export function isInAppPath(path: string | undefined): path is string {
  return Boolean(path?.startsWith('/') && !path.startsWith('//'))
}

export function createPushRegistration(options: PushRegistrationOptions): PushRegistration {
  const { available } = options
  const wanted = options.wanted ?? (() => true)
  let currentToken: string | null = null

  async function sendToken(token: string) {
    const platform = (await loadPush()).pushPlatform()
    if (!platform)
      return
    await options.register({ token, platform })
    currentToken = token
  }

  return {
    available,

    async enable() {
      if (!available)
        return 'unsupported'
      const { permission, token } = await (await loadPush()).enablePush()
      if (token)
        await sendToken(token)
      return permission
    },

    async check() {
      if (!available)
        return 'unsupported'
      return (await loadPush()).checkPushPermission()
    },

    async forget() {
      if (!available || !currentToken)
        return
      await options.unregister(currentToken).catch(() => undefined)
      currentToken = null
    },

    start(navigate) {
      if (!available)
        return () => {}

      let stopped = false
      let stop = () => {}
      void loadPush().then(async (push) => {
        if (stopped)
          return
        const stops = [
          push.onPushToken((token) => {
            if (wanted())
              void sendToken(token).catch(() => undefined)
          }),
          push.onPushTapped((message) => {
            if (isInAppPath(message.data.path))
              navigate(message.data.path)
          }),
        ]
        stop = () => stops.forEach(item => item())

        if (wanted() && await push.checkPushPermission() === 'granted') {
          const { token } = await push.enablePush()
          if (token && !stopped)
            await sendToken(token).catch(() => undefined)
        }
      })

      return () => {
        stopped = true
        stop()
      }
    },
  }
}
