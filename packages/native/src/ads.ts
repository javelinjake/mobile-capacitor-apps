import { AdMob, MaxAdContentRating, RewardAdPluginEvents } from '@capacitor-community/admob'
import { isNativePlatform } from './platform'

/**
 * Rewarded ads through Google AdMob: an ad the person chooses to watch, for a reward the app's server pays once
 * Google confirms it was watched to the end (server-side verification, `user` and `note` below). Opt-in capability
 * `ads`. Ads are non-personalised and family-safe, and Google's own consent form is shown where the law needs it.
 * Nothing here plays an ad on its own.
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

/**
 * Loads and shows one rewarded ad. `user` and `note` go to Google and come back in its signed callback to the app's
 * server, which pays the reward; the result here only says how the ad went. Never throws. `onShown` runs when the ad
 * is on screen, so the app can stop saying it is loading.
 */
export async function showRewardedAd(options: { adId: string, user: string, note: string, testing: boolean, onShown?: () => void }): Promise<AdOutcome> {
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
    await AdMob.prepareRewardVideoAd({ adId: options.adId, isTesting: options.testing, npa: true, ssv: { userId: options.user, customData: options.note } })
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
