import { AdMob, InterstitialAdPluginEvents, MaxAdContentRating, RewardAdPluginEvents } from '@capacitor-community/admob'
import { isNativePlatform } from './platform'

/**
 * Ads through Google AdMob. A rewarded ad is one the person chooses to watch, for a reward the app's server pays once
 * Google confirms it was watched to the end (server-side verification, `user` and `note` below), or the app itself
 * pays when it has no server. A full-screen ad (`loadInterstitialAd`) is one the app shows between two things. Opt-in
 * capability `ads`. Ads are non-personalised and family-safe, and Google's own consent form is shown where the law
 * needs it. Nothing here plays an ad on its own.
 */

export type AdOutcome = 'watched' | 'closed' | 'unavailable'

let started: Promise<boolean> | undefined

/**
 * Starts the ads SDK once: asks Google's consent form where the person's region needs one (and shows it if it has
 * not been answered), then initialises with non-personalised, general-audience settings. False when ads cannot be
 * requested (the web, no consent, or the SDK failed), and the app hides its ad buttons.
 */
export function prepareAds(options: { testing: boolean }): Promise<boolean> {
  if (!isNativePlatform())
    return Promise.resolve(false)
  started ??= (async () => {
    try {
      let consent = await AdMob.requestConsentInfo()
      if (!consent.canRequestAds && consent.isConsentFormAvailable)
        consent = await AdMob.showConsentForm()
      if (!consent.canRequestAds)
        return false
      await AdMob.initialize({ initializeForTesting: options.testing, maxAdContentRating: MaxAdContentRating.General, tagForChildDirectedTreatment: false })
      return true
    }
    catch {
      return false
    }
  })()
  const attempt = started
  // A failure is not kept: the next ask tries again.
  void attempt.then((ok) => {
    if (!ok && started === attempt)
      started = undefined
  })
  return attempt
}

/** What Google passes on to the app's server, for an app that has one. */
function serverCheck({ user, note }: RewardedAdOptions) {
  return user === undefined || note === undefined ? {} : { ssv: { userId: user, customData: note } }
}

export interface RewardedAdOptions {
  adId: string
  testing: boolean
  /** Sent to Google and returned in its signed callback to the app's server. Leave both out in an app with no server. */
  user?: string
  note?: string
  /** Runs when the ad is on screen, so the app can stop saying it is loading. */
  onShown?: () => void
}

/**
 * Loads and shows one rewarded ad. With `user` and `note`, Google's signed callback tells the app's server, which pays
 * the reward; the result here only says how the ad went. Without them the app pays the reward on `watched`: fine for
 * something of no value elsewhere (a hint), never for anything a server grants. Never throws.
 */
export async function showRewardedAd(options: RewardedAdOptions): Promise<AdOutcome> {
  if (!await prepareAds({ testing: options.testing }))
    return 'unavailable'
  let rewarded = false
  let finish: (how: 'dismissed' | 'failed') => void = () => {}
  const ended = new Promise<'dismissed' | 'failed'>((resolve) => {
    finish = resolve
  })
  const listening: Array<{ remove: () => Promise<void> }> = []
  try {
    // The plugin's own promise for showing an ad settles only when a reward is earned: close the ad early and it
    // never does, which left the button busy for good. So the end of the ad is taken from its events instead: it was
    // dismissed (with or without a reward), or it failed to show. Waiting for the dismissal also means the app does
    // not carry on underneath an ad that is still on screen.
    listening.push(
      await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        rewarded = true
      }),
      await AdMob.addListener(RewardAdPluginEvents.Showed, () => options.onShown?.()),
      await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => finish('dismissed')),
      await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => finish('failed')),
    )
    await AdMob.prepareRewardVideoAd({ adId: options.adId, isTesting: options.testing, npa: true, ...serverCheck(options) })
    // Not awaited, for the reason above. A rejection (nothing was ready to show) ends it too.
    void AdMob.showRewardVideoAd().catch(() => finish('failed'))
    const how = await ended
    return rewarded ? 'watched' : how === 'dismissed' ? 'closed' : 'unavailable'
  }
  catch {
    return rewarded ? 'watched' : 'unavailable'
  }
  finally {
    await Promise.all(listening.map(handle => handle.remove().catch(() => {})))
  }
}

/** Shows an ad that is ready, and answers once it has been closed. `unavailable` when it would not show after all. */
export type ShowAd = () => Promise<'closed' | 'unavailable'>

/**
 * Gets one full-screen ad ready, for the app to show at a natural break. Answers with a function that shows it, or null
 * when there is none to be had (offline, no consent, nothing to fill it). Ask early and show only if it has arrived:
 * then nobody waits for an ad to load. Never throws.
 */
export async function loadInterstitialAd(options: { adId: string, testing: boolean }): Promise<ShowAd | null> {
  if (!await prepareAds({ testing: options.testing }))
    return null
  try {
    await AdMob.prepareInterstitial({ adId: options.adId, isTesting: options.testing, npa: true })
    return showLoadedInterstitial
  }
  catch {
    return null
  }
}

async function showLoadedInterstitial(): Promise<'closed' | 'unavailable'> {
  let finish: (how: 'closed' | 'unavailable') => void = () => {}
  const ended = new Promise<'closed' | 'unavailable'>((resolve) => {
    finish = resolve
  })
  const listening: Array<{ remove: () => Promise<void> }> = []
  try {
    listening.push(
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => finish('closed')),
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => finish('unavailable')),
    )
    void AdMob.showInterstitial().catch(() => finish('unavailable'))
    return await ended
  }
  catch {
    return 'unavailable'
  }
  finally {
    await Promise.all(listening.map(handle => handle.remove().catch(() => {})))
  }
}

/** Opens Google's privacy options form, where the person can change their ad consent. */
export async function showAdChoices(): Promise<void> {
  if (!isNativePlatform())
    return
  try {
    await AdMob.showPrivacyOptionsForm()
  }
  catch {
    // No form for this region: there is nothing to change.
  }
}
