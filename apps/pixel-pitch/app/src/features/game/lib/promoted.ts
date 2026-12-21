import { telemetry } from '@/lib/telemetry/telemetry'

const KEY = 'pp-promoted-reported'

/**
 * Reports a promotion once, wherever the player first sees it: the club news or the match that won it. The highest
 * league reported is kept on the device, so seeing the same promotion again does not count it twice.
 */
export function reportPromotion(tier: number) {
  const reported = Number(localStorage.getItem(KEY) ?? 0)
  if (tier <= reported)
    return
  localStorage.setItem(KEY, String(tier))
  telemetry.track('promoted', { tier })
}
