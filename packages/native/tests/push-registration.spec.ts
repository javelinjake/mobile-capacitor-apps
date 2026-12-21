import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createLiveUpdates } from '../src/live-updates'
import { createPushRegistration, isInAppPath } from '../src/push-registration'

const phone = vi.hoisted(() => ({
  native: true,
  permission: 'granted' as 'granted' | 'prompt',
  token: 'token-1' as string | null,
  onToken: null as ((token: string) => void) | null,
  onTapped: null as ((message: { data: Record<string, string> }) => void) | null,
  ready: vi.fn(),
}))

vi.mock('../src/platform', () => ({ isNativePlatform: () => phone.native }))
vi.mock('../src/updates', () => ({ markAppReady: phone.ready }))
vi.mock('../src/push', () => ({
  pushPlatform: () => 'ios',
  checkPushPermission: async () => phone.permission,
  enablePush: async () => ({ permission: 'granted', token: phone.token }),
  onPushToken: (callback: (token: string) => void) => {
    phone.onToken = callback
    return () => {
      phone.onToken = null
    }
  },
  onPushTapped: (callback: (message: { data: Record<string, string> }) => void) => {
    phone.onTapped = callback
    return () => {
      phone.onTapped = null
    }
  },
}))

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

function setUp(options: { available?: boolean, wanted?: () => boolean } = {}) {
  const register = vi.fn(async () => undefined)
  const unregister = vi.fn(async () => undefined)
  const push = createPushRegistration({ available: options.available ?? true, register, unregister, wanted: options.wanted })
  return { push, register, unregister }
}

beforeEach(() => {
  phone.native = true
  phone.permission = 'granted'
  phone.token = 'token-1'
  phone.ready.mockClear()
})

describe('createPushRegistration', () => {
  it('does nothing, and says so, when push is not available', async () => {
    const { push, register } = setUp({ available: false })
    expect(await push.enable()).toBe('unsupported')
    expect(await push.check()).toBe('unsupported')
    push.start(() => {})()
    expect(register).not.toHaveBeenCalled()
  })

  it('registers the device when turned on, and forgets the same token before sign-out', async () => {
    const { push, register, unregister } = setUp()
    expect(await push.enable()).toBe('granted')
    expect(register).toHaveBeenCalledWith({ token: 'token-1', platform: 'ios' })
    await push.forget()
    expect(unregister).toHaveBeenCalledWith('token-1')
    await push.forget()
    expect(unregister).toHaveBeenCalledTimes(1)
  })

  it('registers again at launch, sends rotated tokens, and opens only paths inside the app', async () => {
    const { push, register } = setUp()
    const navigate = vi.fn()
    const stop = push.start(navigate)
    await flush()
    expect(register).toHaveBeenCalledWith({ token: 'token-1', platform: 'ios' })

    phone.onToken?.('token-2')
    await flush()
    expect(register).toHaveBeenLastCalledWith({ token: 'token-2', platform: 'ios' })

    phone.onTapped?.({ data: { path: '//evil.example.com' } })
    phone.onTapped?.({ data: { path: '/crew' } })
    expect(navigate).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith('/crew')
    stop()
    expect(phone.onToken).toBeNull()
  })

  it('leaves the phone unregistered while the person has switched pushes off', async () => {
    const { push, register } = setUp({ wanted: () => false })
    const stop = push.start(() => {})
    await flush()
    phone.onToken?.('token-2')
    await flush()
    expect(register).not.toHaveBeenCalled()
    stop()
  })

  it('accepts in-app paths only', () => {
    expect([undefined, '', 'crew', '//x.com', '/crew'].map(isInAppPath)).toEqual([false, false, false, false, true])
  })
})

describe('createLiveUpdates', () => {
  it('reports the app ready only when the capability is on in a native app', async () => {
    createLiveUpdates(false).reportAppReady()
    phone.native = false
    expect(createLiveUpdates(true).on).toBe(false)
    phone.native = true
    const updates = createLiveUpdates(true)
    expect(updates.on).toBe(true)
    updates.reportAppReady()
    await flush()
    expect(phone.ready).toHaveBeenCalledTimes(1)
  })
})
