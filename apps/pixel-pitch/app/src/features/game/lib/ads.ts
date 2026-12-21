import { getPlatform, isNativePlatform } from '@ld/native'

/**
 * Where rewarded ads come from. `ads`: Google AdMob on the phone, paid by the server once Google confirms the ad was
 * watched. `pretend`: the mock data build (the playtest), which shows a short stand-in and pays at once. `unavailable`:
 * the web, which has no rewarded ads, so the buttons are not shown (a League Pass holder still gets the reward).
 */
export type AdMode = 'ads' | 'pretend' | 'unavailable'

export function adMode(): AdMode {
  if (import.meta.env.VITE_DATA_MODE !== 'live')
    return 'pretend'
  if (!isNativePlatform())
    return 'unavailable'
  // A built app with no ad unit of its own could only show Google's sample ads, and those never tell the server the
  // ad was watched, so the reward would never be paid. Better no button than a promise that is not kept.
  return adUnit().testing && !import.meta.env.DEV ? 'unavailable' : 'ads'
}

/** Google's sample rewarded units: they only ever show test ads. */
const TEST_UNITS = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' } as const
/** Every one of Google's sample ids starts with this publisher id. */
const GOOGLE_SAMPLE_PUBLISHER = 'ca-app-pub-3940256099942544'

/**
 * The rewarded ad unit for this phone, and whether it only shows test ads: the dev server always does (so a real unit
 * is never clicked by its own developer, which AdMob forbids), and so does a build with no real unit set.
 */
export function adUnit(): { id: string, testing: boolean } {
  const platform = getPlatform() === 'ios' ? 'ios' : 'android'
  const real = (platform === 'ios' ? import.meta.env.VITE_ADMOB_REWARDED_IOS : import.meta.env.VITE_ADMOB_REWARDED_ANDROID)?.trim()
  const sample = !real || real.startsWith(GOOGLE_SAMPLE_PUBLISHER)
  return !sample && !import.meta.env.DEV ? { id: real!, testing: false } : { id: real || TEST_UNITS[platform], testing: true }
}
