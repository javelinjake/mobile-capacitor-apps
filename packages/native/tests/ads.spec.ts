import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * A stand-in for the AdMob plugin that behaves the way the real one does: its promise for showing an ad settles only
 * when a reward is earned, never when the ad is closed early, and everything else arrives as events.
 */
const plugin = vi.hoisted(() => ({
  listeners: new Map<string, Set<(data?: unknown) => void>>(),
  canRequestAds: true,
  prepareError: undefined as unknown,
  showError: undefined as unknown,
  shown: 0,
  earn: undefined as undefined | (() => void),
  emit(event: string) {
    for (const listener of plugin.listeners.get(event) ?? [])
      listener()
  },
}))

vi.mock('../src/platform', () => ({ isNativePlatform: () => true }))

vi.mock('@capacitor-community/admob', () => ({
  MaxAdContentRating: { General: 'General' },
  RewardAdPluginEvents: { Rewarded: 'rewarded', Showed: 'showed', Dismissed: 'dismissed', FailedToShow: 'failedToShow' },
  AdMob: {
    requestConsentInfo: async () => ({ canRequestAds: plugin.canRequestAds, isConsentFormAvailable: false }),
    showConsentForm: async () => ({ canRequestAds: plugin.canRequestAds }),
    initialize: async () => {},
    addListener: async (event: string, listener: () => void) => {
      const set = plugin.listeners.get(event) ?? new Set()
      set.add(listener)
      plugin.listeners.set(event, set)
      return { remove: async () => void set.delete(listener) }
    },
    prepareRewardVideoAd: async () => {
      if (plugin.prepareError)
        throw plugin.prepareError
    },
    showRewardVideoAd: () => {
      plugin.shown++
      if (plugin.showError)
        return Promise.reject(plugin.showError)
      return new Promise<void>((resolve) => {
        plugin.earn = () => {
          plugin.emit('rewarded')
          resolve()
        }
      })
    },
  },
}))

const options = { adId: 'unit', user: '7', note: 'stadium.1.sig', testing: true }
const settle = () => new Promise(resolve => setTimeout(resolve, 0))
const listenerCount = () => [...plugin.listeners.values()].reduce((sum, set) => sum + set.size, 0)

describe('showRewardedAd', () => {
  beforeEach(() => {
    vi.resetModules()
    plugin.listeners.clear()
    plugin.canRequestAds = true
    plugin.prepareError = undefined
    plugin.showError = undefined
    plugin.shown = 0
    plugin.earn = undefined
  })

  it('answers "closed" when the ad is closed before the reward, instead of waiting for ever', async () => {
    const { showRewardedAd } = await import('../src/ads')
    const outcome = showRewardedAd(options)
    await settle()
    expect(plugin.shown).toBe(1)

    plugin.emit('dismissed')

    expect(await outcome).toBe('closed')
    expect(listenerCount()).toBe(0)
  })

  it('answers "watched" once the ad has paid its reward and been closed, and not before it is closed', async () => {
    const { showRewardedAd } = await import('../src/ads')
    const shown = vi.fn()
    let done: string | undefined
    const outcome = showRewardedAd({ ...options, onShown: shown }).then(result => (done = result))
    await settle()

    plugin.emit('showed')
    plugin.earn?.()
    await settle()
    expect(shown).toHaveBeenCalledOnce()
    expect(done).toBeUndefined()

    plugin.emit('dismissed')
    expect(await outcome).toBe('watched')
  })

  it('answers "unavailable" when no ad loads, the ad fails to show, or ads cannot be requested', async () => {
    const { showRewardedAd } = await import('../src/ads')

    plugin.prepareError = new Error('no fill')
    expect(await showRewardedAd(options)).toBe('unavailable')
    plugin.prepareError = undefined

    plugin.showError = new Error('not ready')
    expect(await showRewardedAd(options)).toBe('unavailable')
    plugin.showError = undefined

    const failed = showRewardedAd(options)
    await settle()
    plugin.emit('failedToShow')
    expect(await failed).toBe('unavailable')
    expect(listenerCount()).toBe(0)
  })

  it('shows no ad when the person has not agreed to ads', async () => {
    plugin.canRequestAds = false
    const { showRewardedAd } = await import('../src/ads')

    expect(await showRewardedAd(options)).toBe('unavailable')
    expect(plugin.shown).toBe(0)
  })
})
