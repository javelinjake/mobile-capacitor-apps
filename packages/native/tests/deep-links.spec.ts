import { beforeEach, describe, expect, it, vi } from 'vitest'

const getLaunchUrl = vi.fn(async () => ({ url: 'https://app.example.com/invite/ABC' }))

vi.mock('@capacitor/app', () => ({
  App: {
    getLaunchUrl: () => getLaunchUrl(),
    addListener: vi.fn(async () => ({ remove: async () => {} })),
  },
}))

async function freshModule() {
  vi.resetModules()
  return import('../src/use-deep-links')
}

describe('takeLaunchPath', () => {
  beforeEach(() => {
    getLaunchUrl.mockClear()
  })

  it('gives the launch link to the first mounted caller, once per launch', async () => {
    const { takeLaunchPath } = await freshModule()

    expect(await takeLaunchPath(() => true)).toBe('/invite/ABC')
    // A remount later in the same launch does not navigate there again.
    expect(await takeLaunchPath(() => true)).toBeNull()
    expect(getLaunchUrl).toHaveBeenCalledTimes(1)
  })

  it('skips a Strict Mode first mount that unmounted before the link arrived', async () => {
    const { takeLaunchPath } = await freshModule()

    let firstMounted = true
    const first = takeLaunchPath(() => firstMounted)
    firstMounted = false
    const second = takeLaunchPath(() => true)

    expect(await first).toBeNull()
    expect(await second).toBe('/invite/ABC')
    expect(getLaunchUrl).toHaveBeenCalledTimes(1)
  })

  it('gives null when the app was not opened from a link', async () => {
    getLaunchUrl.mockResolvedValueOnce(undefined as never)
    const { takeLaunchPath } = await freshModule()
    expect(await takeLaunchPath(() => true)).toBeNull()
  })
})
