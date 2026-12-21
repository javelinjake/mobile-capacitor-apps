import type { AdReward, GameResponse } from '@ld/pixel-pitch-core'
import { adOffers, passSkipsAd } from '@ld/pixel-pitch-core'
import { useDialogFocus } from '@ld/react-utils'
import { useToast } from '@ld/ui'
import { useEffect, useRef } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { adMode } from '../lib/ads'
import { useServerNow } from '../lib/server-clock'
import { PRETEND_AD_MS, useAdReward } from '../mutations/use-ad-reward'
import { useGameConfig } from '../queries/use-game'

/** The playtest build's stand-in for an ad: two seconds, then the reward, so the flow can be felt with no ad network. */
function PretendAd() {
  const dialog = useRef<HTMLDivElement>(null)
  // Focus and Tab stay on the ad while it plays; it ends by itself, so Escape does nothing.
  useDialogFocus(true, dialog, () => {})
  return (
    <div ref={dialog} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 pp-overlay" role="dialog" aria-modal="true" aria-label="Pretend ad">
      <div className="flex w-full max-w-sm flex-col items-center gap-3 bg-base-100 p-5 text-center shadow-[inset_0_0_0_3px_var(--color-accent)]">
        <span className="font-display text-sm text-accent">PRETEND AD</span>
        <span>A real ad plays here in a store build. This playtest build pays the reward without one.</span>
        <div className="h-2 w-full bg-base-200"><div className="h-2 bg-accent" style={{ animation: `pp-ad-progress ${PRETEND_AD_MS}ms linear forwards` }} /></div>
      </div>
    </div>
  )
}

/**
 * One opt-in ad reward: a button the player chooses to press, never an ad on its own. It shows only while the reward
 * is on offer (and there is a way to watch, or the League Pass), with how many are left today. A League Pass holder
 * gets it with no ad, except a pack, which is random and so always needs the ad (`passSkipsAd`). `onDone` runs once the
 * reward is paid.
 */
export function AdRewardButton({ game, reward, label, onDone, className = '' }: { game: GameResponse, reward: AdReward, label: string, onDone?: () => void, className?: string }) {
  const config = useGameConfig()
  const toast = useToast()
  const now = useServerNow(game)
  const offer = adOffers(game.club.state, config, now)[reward]
  const pass = game.club.state.idle.hasPass && passSkipsAd(reward)
  const shown = offer.open && (pass || adMode() !== 'unavailable')
  const { run, busy, pretending, stage } = useAdReward(game, reward)
  useEffect(() => {
    if (shown)
      telemetry.track('ad_offer_shown', { reward })
  }, [shown, reward])
  if (!shown)
    return null

  const press = () => run().then((result) => {
    if (result === 'paid')
      onDone?.()
    else if (result === 'confirming')
      toast.push('Thanks for watching. Your reward arrives in a moment.', 'success')
    else if (result === 'closed')
      toast.push('The ad was closed early, so there is no reward this time.', 'error')
    else
      toast.push('No ad is available right now. Try again later.', 'error')
  }).catch(error => toast.push(formatError(error), 'error'))

  return (
    <>
      <button type="button" data-sound="none" className={`btn btn-outline btn-accent h-auto min-h-11 py-2 leading-snug ${className}`} disabled={busy} onClick={press}>
        <span className="flex flex-col items-center">
          <span>{pass ? `${label} · League Pass` : `▶ ${label} · watch an ad`}</span>
          {/* An ad takes a few seconds to fetch after the tap, and the server a few more to pay: say so, so a
              greyed-out button does not look broken. */}
          <span className="text-xs font-normal opacity-80" aria-live="polite">
            {stage === 'loading' ? 'Finding an ad…' : stage === 'confirming' ? 'Adding your reward…' : offer.left === 0 ? 'The last one today' : `${offer.left} more today after this`}
          </span>
        </span>
      </button>
      {pretending ? <PretendAd /> : null}
    </>
  )
}
