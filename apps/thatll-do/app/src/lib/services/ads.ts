import type { AdOutcome } from '@ld/native/ads'
import { getPlatform, isNativePlatform } from '@ld/native'
import { sleep } from '@ld/utils/async/sleep'
import { isMockBuild } from '@/lib/build'

/** How long the playtest's pretend advert takes. */
const PRETEND_AD_MS = 900

/** This phone's advert, from AdMob. Nothing on the web, or in a build that was given none. */
function adUnit(): string | undefined {
  const { VITE_ADMOB_REWARDED_IOS: ios, VITE_ADMOB_REWARDED_ANDROID: android } = import.meta.env
  return (getPlatform() === 'ios' ? ios : android)?.trim() || undefined
}

/**
 * Whether there could ever be an advert here. Where there could not, the neighbour goes for nothing, and nothing on the
 * screen mentions adverts.
 */
export function hasAds(): boolean {
  return isMockBuild || (isNativePlatform() && adUnit() !== undefined)
}

/** Whether Google's own form can be opened, to change an answer about adverts. */
export function hasAdChoices(): boolean {
  return isNativePlatform() && adUnit() !== undefined
}

/** One advert, because somebody asked for it. `unavailable` when none would load: the neighbour goes anyway. */
export async function watchOneAd(): Promise<AdOutcome> {
  if (isMockBuild) {
    await sleep(PRETEND_AD_MS)
    return 'watched'
  }
  const adId = adUnit()
  if (!isNativePlatform() || !adId)
    return 'unavailable'
  const { showRewardedAd } = await import('@ld/native/ads')
  // Only a store build shows real ones: AdMob forbids a developer from pressing their own.
  return showRewardedAd({ adId, testing: import.meta.env.VITE_APP_ENV !== 'prod' })
}

export async function openAdChoices() {
  const { showAdChoices } = await import('@ld/native/ads')
  await showAdChoices()
}
