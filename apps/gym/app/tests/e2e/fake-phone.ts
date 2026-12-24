import type { Page } from '@playwright/test'

interface Waiting { id: number, title: string, body: string, schedule: { at: string } }

/** Stands in for the native side of the notifications plugin, so the app's own scheduling can be watched in a browser. */
export async function fakePhone(page: Page, { platform = 'android', allow = true } = {}) {
  await page.addInitScript(({ platform, allow }) => {
    const key = 'fake-phone'
    const read = () => JSON.parse(localStorage.getItem(key) ?? '{"display":"prompt","asked":0,"waiting":[]}')
    const write = (patch: object) => localStorage.setItem(key, JSON.stringify({ ...read(), ...patch }))
    const methods: Record<string, (options: any) => unknown> = {
      checkPermissions: () => ({ display: read().display }),
      requestPermissions: () => {
        write({ display: allow ? 'granted' : 'denied', asked: read().asked + 1 })
        return { display: read().display }
      },
      getPending: () => ({ notifications: read().waiting }),
      cancel: ({ notifications }) => write({ waiting: read().waiting.filter((n: { id: number }) => !notifications.some((c: { id: number }) => c.id === n.id)) }),
      schedule: ({ notifications }) => write({ waiting: [...read().waiting, ...notifications] }),
    }
    Object.assign(window, {
      CapacitorCustomPlatform: { name: platform, plugins: {} },
      Capacitor: {
        PluginHeaders: [{ name: 'LocalNotifications', methods: [...Object.keys(methods).map(name => ({ name, rtype: 'promise' })), { name: 'addListener' }, { name: 'removeListener' }] }],
        nativePromise: async (_plugin: string, method: string, options: unknown) => methods[method]!(options),
        nativeCallback: async () => 'listener',
      },
    })
  }, { platform, allow })
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('fake-phone') ?? '{"display":"prompt","asked":0,"waiting":[]}')) as Promise<{ display: string, asked: number, waiting: Waiting[] }>
  return { state, waiting: async () => (await state()).waiting }
}
