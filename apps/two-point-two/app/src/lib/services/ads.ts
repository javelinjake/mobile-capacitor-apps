import { getPlatform, isNativePlatform } from '@ld/native'
import { adShown, isAdDue } from '@ld/two-point-two-core'
import { isMockBuild } from '@/lib/build'
import { openedAt, phoneNow } from '@/lib/clock'
import { game } from '@/lib/save/game'

/**
 * One short advert between two practice goes, at most every three minutes and never the first time the game is open. Never
 * during a stop, never by the daily, and never once they have paid. The rules are `isAdDue` in the core; the game only
 * calls `maybeShowAd`.
 *
 * `real`: Google AdMob on a phone. `none`: the web, development, the playtest build, and any build with no ad unit.
 */
function unit() {
  const platform = getPlatform()
  const units = { ios: import.meta.env.VITE_ADMOB_INTERSTITIAL_IOS, android: import.meta.env.VITE_ADMOB_INTERSTITIAL_ANDROID }
  return platform === 'web' ? undefined : units[platform]?.trim() || undefined
}

export const hasRealAds = () => !isMockBuild && isNativePlatform() && unit() !== undefined

/**
 * Asks for consent where the law needs it, before any advert is loaded. Google's question comes first, then Apple's
 * about tracking. Called on the home screen, and never in the first session, when there are no adverts to ask about.
 */
export async function askAboutAds() {
  const { save } = game.getView()
  if (!hasRealAds() || save.unlocked || save.sessions < 2)
    return
  const { prepareAds } = await import('@ld/native/ads')
  await prepareAds({ testing: false })
}

/** The only place an advert is ever shown. */
export type AdMoment = 'between-practice'

/** Shows an advert if one is due and there is one to show. Nobody waits long: no advert, no consent or no signal all mean carry on. */
export async function maybeShowAd(_moment: AdMoment): Promise<void> {
  if (!hasRealAds() || !isAdDue(game.getView().save, phoneNow(), openedAt))
    return
  try {
    const { loadInterstitialAd } = await import('@ld/native/ads')
    const show = await loadInterstitialAd({ adId: unit()!, testing: false })
    if (show && await show() === 'closed')
      game.change(save => adShown(save, phoneNow()))
  }
  catch {
    // Practice goes on.
  }
}

export async function openAdChoices() {
  const { showAdChoices } = await import('@ld/native/ads')
  await showAdChoices()
}
