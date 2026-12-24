import type { Save } from '@ld/high-tide-core'
import { adShown, BEACHES, isAdDue, NO_ADS_BEFORE, recordOf } from '@ld/high-tide-core'
import { getPlatform, isNativePlatform } from '@ld/native'
import { isMockBuild } from '@/lib/build'
import { game } from '@/lib/save/game'

/**
 * One short advert after every fourth beach beaten, from the eleventh on. Never after a loss, between tries, or on the
 * daily beach, and never once they have paid. The rules are `isAdDue` in the core; the game only calls `maybeShowAd`.
 *
 * `real`: Google AdMob on a phone. `none`: the web, development, the playtest build, and any build with no ad unit.
 */
function unit() {
  const platform = getPlatform()
  const units = { ios: import.meta.env.VITE_ADMOB_INTERSTITIAL_IOS, android: import.meta.env.VITE_ADMOB_INTERSTITIAL_ANDROID }
  return platform === 'web' ? undefined : units[platform]?.trim() || undefined
}

export const hasRealAds = () => !isMockBuild && isNativePlatform() && unit() !== undefined

/** Past the first ten, where an advert could one day turn up. Nobody is asked anything about adverts before that. */
const isPastTheFirstTen = (save: Save) => BEACHES.slice(0, NO_ADS_BEFORE - 1).filter(({ id }) => recordOf(save, id).stars > 0).length >= NO_ADS_BEFORE - 1

/**
 * Asks for consent where the law needs it, before any advert is loaded. Google's question comes first, then Apple's
 * about tracking. Called on the home screen, never over a beach.
 */
export async function askAboutAds() {
  const { save } = game.getView()
  if (!hasRealAds() || save.unlocked || !isPastTheFirstTen(save))
    return
  const { prepareAds } = await import('@ld/native/ads')
  await prepareAds({ testing: false })
}

/** The only place an advert is ever shown. */
export type AdMoment = 'after-beach'

/**
 * Shows an advert if one is due and there is one to show. True when it was seen, so the way to be rid of them can be
 * offered. Nobody waits long: no advert, no consent or no signal all mean carry on.
 */
export async function maybeShowAd(_moment: AdMoment): Promise<boolean> {
  if (!hasRealAds() || !isAdDue(game.getView().save))
    return false
  try {
    const { loadInterstitialAd } = await import('@ld/native/ads')
    const show = await loadInterstitialAd({ adId: unit()!, testing: false })
    if (!show || await show() !== 'closed')
      return false
    game.change(adShown)
    return true
  }
  catch {
    return false
  }
}

export async function openAdChoices() {
  const { showAdChoices } = await import('@ld/native/ads')
  await showAdChoices()
}
