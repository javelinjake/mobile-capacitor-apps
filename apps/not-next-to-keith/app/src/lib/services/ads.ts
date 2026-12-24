import { getPlatform, isNativePlatform } from '@ld/native'
import { isMockBuild } from '../build'

/**
 * Two kinds of ad and nothing else: one after a solved wedding (at most twice a day), and one the player chooses to
 * watch for another hint. Never at the table, never before a puzzle. With no ad units in the build (.env.example)
 * nothing is shown, and hints are free.
 *
 * `real`: Google AdMob on a phone. `pretend`: development and the playtest build, where a hint takes a
 * moment to arrive and no ad follows a wedding.
 * `none`: the web, and any build with no unit of its own.
 */
export type AdMode = 'real' | 'pretend' | 'none'
type AdKind = 'afterWedding' | 'forHint'

const UNITS: Record<AdKind, { ios?: string, android?: string }> = {
  afterWedding: { ios: import.meta.env.VITE_ADMOB_INTERSTITIAL_IOS, android: import.meta.env.VITE_ADMOB_INTERSTITIAL_ANDROID },
  forHint: { ios: import.meta.env.VITE_ADMOB_REWARDED_IOS, android: import.meta.env.VITE_ADMOB_REWARDED_ANDROID },
}

function unitFor(kind: AdKind): string | undefined {
  const platform = getPlatform()
  return platform === 'web' ? undefined : UNITS[kind][platform]?.trim() || undefined
}

export function adMode(kind: AdKind): AdMode {
  if (isMockBuild)
    return 'pretend'
  return isNativePlatform() && unitFor(kind) ? 'real' : 'none'
}

/** Whether this build has any ads to take away, and any choices about them to change. */
export function hasRealAds(): boolean {
  return adMode('afterWedding') === 'real' || adMode('forHint') === 'real'
}

/** Shows the ad that is ready. True when it was seen, so it can be counted. */
export type ShowAdAfterWedding = () => Promise<boolean>

/**
 * Gets the one ad after a wedding ready while the player reads the family's verdict. Nothing when there is no ad: the
 * game never waits for one.
 */
export async function getAdReady(): Promise<ShowAdAfterWedding | null> {
  if (adMode('afterWedding') !== 'real')
    return null
  const { loadInterstitialAd } = await import('@ld/native/ads')
  const show = await loadInterstitialAd({ adId: unitFor('afterWedding')!, testing: false })
  return show && (async () => await show() === 'closed')
}

/**
 * Asks for consent where the law needs it. Called on the home screen, not over a table or a celebration, and before any
 * ad is loaded. Saying no still leaves a working game: hints are free when there is no ad to show.
 */
export async function askAboutAds() {
  if (!hasRealAds())
    return
  const { prepareAds } = await import('@ld/native/ads')
  await prepareAds({ testing: false })
}

const PRETEND_AD_MS = 1200

/**
 * An ad for another hint. True when the hint has been earned: the ad was watched, or there was no ad to show. Nobody is
 * left stuck because they said no to consent or have no signal.
 */
export async function earnHint(): Promise<boolean> {
  if (adMode('forHint') === 'none')
    return true
  if (adMode('forHint') === 'pretend') {
    await new Promise(resolve => setTimeout(resolve, PRETEND_AD_MS))
    return true
  }
  const { showRewardedAd } = await import('@ld/native/ads')
  return await showRewardedAd({ adId: unitFor('forHint')!, testing: false }) !== 'closed'
}

export async function openAdChoices() {
  const { showAdChoices } = await import('@ld/native/ads')
  await showAdChoices()
}
