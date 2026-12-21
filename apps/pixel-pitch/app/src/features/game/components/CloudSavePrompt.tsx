import type { GameResponse } from '@ld/pixel-pitch-core'
import { crewsUnlocked, dayIndex } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { Link } from 'react-router'
import { SocialSignInButtons } from '@/components/auth/SocialSignInButtons'
import { socialProviders } from '@/lib/auth/social'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useAuthStore } from '@/stores/auth.store'
import { useGameConfig } from '../queries/use-game'
import { AccountGiftLine } from './AccountGift'

const KEY = 'pp-cloud-prompt'
/** Not now on the crews version: kept apart, so reaching crews asks again even after a Not now on the first. */
const CREWS_KEY = 'pp-cloud-prompt-crews'
const DAY = 24 * 60 * 60_000
/** Asked again this long after Not now. */
const AGAIN_MS = 2 * DAY

function dismissedAt(key: string): number {
  try {
    return Number(localStorage.getItem(key) ?? 0)
  }
  catch {
    return 0
  }
}

/**
 * For a player still on a guest club: a nudge to save it to the cloud, with the welcome gift for doing it. It comes
 * once the club is a couple of days old (so a lost phone does not lose it), and again when crews open, since a crew
 * needs an account. Not now hides it for two days. The shop asks the same before any purchase. On a phone it is one
 * tap with the Google or Apple account already on it; email is the other way, and the only one on the web.
 */
export function CloudSavePrompt({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const guest = useAuthStore(state => state.user?.isAnonymous ?? false)
  const crewsOpen = crewsUnlocked(game.club.state.league.tier, config)
  const key = crewsOpen ? CREWS_KEY : KEY
  const [hidden, setHidden] = useState(() => ({ [KEY]: dismissedAt(KEY), [CREWS_KEY]: dismissedAt(CREWS_KEY) }))
  // Two days since the club was first seen (matches no longer tell: the opening run plays them as fast as the player likes).
  const { firstDay } = game.club.state.cups
  const oldEnough = firstDay >= 0 && dayIndex(game.now, config) - firstDay >= 2
  if (!guest || !(oldEnough || crewsOpen) || Date.now() - hidden[key] < AGAIN_MS)
    return null

  const hide = () => {
    const now = Date.now()
    try {
      localStorage.setItem(key, String(now))
    }
    catch {
      // Not kept; it hides for this visit.
    }
    setHidden({ ...hidden, [key]: now })
  }
  const from = crewsOpen ? 'crews' : 'prompt'
  const oneTap = socialProviders().length > 0
  return (
    <section className="flex flex-col gap-2 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Save your club">
      <span className="font-bold text-accent">{crewsOpen ? 'Save your club to join a crew' : 'Keep your club safe'}</span>
      <span>{crewsOpen ? 'Crews need an account, so your place in one survives a new phone.' : `${game.club.name} lives only on this phone. ${oneTap ? 'Save it to the cloud and a new phone brings it back.' : 'Save it to the cloud and play on any device.'}`}</span>
      <AccountGiftLine />
      {oneTap
        ? (
            <>
              <SocialSignInButtons from={from} />
              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost min-h-11 flex-1" onClick={hide}>Not now</button>
                <Link to="/register?link=1" className="btn btn-ghost min-h-11 flex-1" onClick={() => telemetry.track('cloud_save_started', { from })}>Use email</Link>
              </div>
            </>
          )
        : (
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost min-h-11 flex-1" onClick={hide}>Not now</button>
              <Link to="/register?link=1" className="btn btn-accent min-h-11 flex-1" onClick={() => telemetry.track('cloud_save_started', { from })}>Save my club</Link>
            </div>
          )}
    </section>
  )
}
