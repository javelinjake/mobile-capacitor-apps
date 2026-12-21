import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isNativeBuildTarget } from '../src/build-target'
import { InstallBanner, ReloadPrompt, useInstallPrompt, useServiceWorker } from '../src/index'
import { registerSW as stubRegisterSW } from '../src/register-stub'
import { renderHook } from './hook-harness'

vi.mock('react', async (importOriginal) => {
  const harness = await import('./hook-harness')
  return { ...await importOriginal<typeof import('react')>(), useState: harness.useState, useEffect: harness.useEffect }
})

const sw = vi.hoisted(() => {
  const update = vi.fn(async (_reload?: boolean) => {})
  let options: { immediate?: boolean, onNeedRefresh?: () => void, onOfflineReady?: () => void } | undefined
  const registerSW = vi.fn((given?: typeof options) => {
    options = given
    return update
  })
  return { update, registerSW, options: () => options }
})

vi.mock('virtual:pwa-register', () => ({ registerSW: sw.registerSW }))

beforeEach(() => {
  sw.registerSW.mockClear()
  sw.update.mockClear()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('isNativeBuildTarget', () => {
  it('is true only for a native Capacitor bundle', () => {
    vi.stubEnv('VITE_BUILD_TARGET', 'native')
    expect(isNativeBuildTarget()).toBe(true)
    vi.stubEnv('VITE_BUILD_TARGET', 'web')
    expect(isNativeBuildTarget()).toBe(false)
  })
})

describe('register stub', () => {
  it('stands in for vite-plugin-pwa in native builds and does nothing', async () => {
    await expect(stubRegisterSW()()).resolves.toBeUndefined()
  })
})

describe('useServiceWorker', () => {
  it('registers on the web without reloading at once, and reports a waiting update', async () => {
    const hook = renderHook(() => useServiceWorker())
    await vi.dynamicImportSettled()

    expect(sw.registerSW).toHaveBeenCalledTimes(1)
    expect(sw.options()?.immediate).toBe(false)
    expect(hook.current()).toMatchObject({ needRefresh: false, offlineReady: false })

    sw.options()?.onNeedRefresh?.()
    sw.options()?.onOfflineReady?.()
    expect(hook.current()).toMatchObject({ needRefresh: true, offlineReady: true })
  })

  it('reloads the page when the player accepts the update', async () => {
    const hook = renderHook(() => useServiceWorker())
    await vi.dynamicImportSettled()
    await hook.current().update()
    expect(sw.update).toHaveBeenCalledWith(true)
  })

  it('never registers in a native build', async () => {
    vi.stubEnv('VITE_BUILD_TARGET', 'native')
    const hook = renderHook(() => useServiceWorker())
    await vi.dynamicImportSettled()
    expect(sw.registerSW).not.toHaveBeenCalled()
    await hook.current().update()
    expect(sw.update).not.toHaveBeenCalled()
  })

  it('does not register when the app turns it off', async () => {
    renderHook(() => useServiceWorker({ enabled: false }))
    await vi.dynamicImportSettled()
    expect(sw.registerSW).not.toHaveBeenCalled()
  })

  it('does not register after the screen has gone', async () => {
    const hook = renderHook(() => useServiceWorker())
    hook.unmount()
    await vi.dynamicImportSettled()
    expect(sw.registerSW).not.toHaveBeenCalled()
  })
})

describe('useInstallPrompt', () => {
  function installEvent() {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & { prompt: () => Promise<void> }
    event.prompt = vi.fn(async () => {})
    return event
  }

  it('keeps the browser\'s install prompt for later and offers it', async () => {
    const target = new EventTarget()
    vi.stubGlobal('window', target)
    const hook = renderHook(() => useInstallPrompt())
    expect(hook.current().canInstall).toBe(false)

    const event = installEvent()
    target.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    const { canInstall, promptInstall } = hook.current()
    expect(canInstall).toBe(true)
    await promptInstall?.()
    expect(event.prompt).toHaveBeenCalledTimes(1)
  })

  it('stops listening when the screen goes', () => {
    const target = new EventTarget()
    vi.stubGlobal('window', target)
    const hook = renderHook(() => useInstallPrompt())
    hook.unmount()
    const event = installEvent()
    target.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('never listens in a native build', () => {
    vi.stubEnv('VITE_BUILD_TARGET', 'native')
    const target = new EventTarget()
    const listen = vi.spyOn(target, 'addEventListener')
    vi.stubGlobal('window', target)
    renderHook(() => useInstallPrompt())
    expect(listen).not.toHaveBeenCalled()
  })
})

/** Every string in a rendered element, in order. The components are plain functions, so no renderer is needed. */
function text(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean')
    return ''
  if (typeof node === 'string' || typeof node === 'number')
    return String(node)
  if (Array.isArray(node))
    return node.map(text).join(' ')
  return text((node as ReactElement<{ children?: unknown }>).props.children)
}

function buttons(node: unknown): Array<{ label: string, disabled?: boolean, onClick?: () => void }> {
  if (!node || typeof node !== 'object')
    return []
  if (Array.isArray(node))
    return node.flatMap(buttons)
  const element = node as ReactElement<{ children?: unknown, disabled?: boolean, onClick?: () => void }>
  if (element.type === 'button')
    return [{ label: text(element), disabled: element.props.disabled, onClick: element.props.onClick }]
  return buttons(element.props.children)
}

describe('reloadPrompt', () => {
  const handlers = () => ({ onUpdate: vi.fn(), onDismiss: vi.fn() })

  it('shows nothing until an update is waiting', () => {
    expect(ReloadPrompt({ needRefresh: false, blocked: false, ...handlers() })).toBeNull()
  })

  it('offers a reload, and a later', () => {
    const on = handlers()
    const prompt = ReloadPrompt({ needRefresh: true, blocked: false, ...on })
    expect(text(prompt)).toContain('Reload to use the latest version.')
    const [later, reload] = buttons(prompt)
    expect(reload).toMatchObject({ label: 'Reload', disabled: false })
    reload!.onClick!()
    later!.onClick!()
    expect(on.onUpdate).toHaveBeenCalledTimes(1)
    expect(on.onDismiss).toHaveBeenCalledTimes(1)
  })

  it('holds the reload while work is waiting to be sent, and says why', () => {
    const prompt = ReloadPrompt({ needRefresh: true, blocked: true, blockedReason: '2 moves still sending.', ...handlers() })
    expect(text(prompt)).toContain('2 moves still sending.')
    expect(buttons(prompt).find(button => button.label === 'Reload')?.disabled).toBe(true)
    expect(text(ReloadPrompt({ needRefresh: true, blocked: true, ...handlers() }))).toContain('Finish pending work before reloading.')
  })
})

describe('installBanner', () => {
  it('shows only when the browser offers an install, and never in a native build', () => {
    const onInstall = vi.fn()
    expect(InstallBanner({ canInstall: false, onInstall })).toBeNull()
    const banner = InstallBanner({ canInstall: true, onInstall })
    expect(text(banner)).toContain('Install this app')
    buttons(banner)[0]!.onClick!()
    expect(onInstall).toHaveBeenCalledTimes(1)

    vi.stubEnv('VITE_BUILD_TARGET', 'native')
    expect(InstallBanner({ canInstall: true, onInstall })).toBeNull()
  })
})
