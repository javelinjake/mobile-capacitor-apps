import type { AdReward, GameResponse } from '@ld/pixel-pitch-core'
import { dayIndex, passSkipsAd, usedToday } from '@ld/pixel-pitch-core'
import { sleep } from '@ld/utils/async/sleep'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { buzz } from '@/lib/haptics/haptics'
import { telemetry } from '@/lib/telemetry/telemetry'
import { gameApi } from '../api/game-api'
import { adMode, adUnit } from '../lib/ads'
import { gameKeys } from '../queries/game.keys'
import { useGameConfig } from '../queries/use-game'
import { writeClub } from '../queries/write-club'
import { useGameAction } from './use-game-action'

/** How long the playtest's stand-in ad runs. */
export const PRETEND_AD_MS = 2000
const CONFIRM_TRIES = 10
const CONFIRM_GAP_MS = 2000

export type AdRun = 'paid' | 'confirming' | 'closed' | 'unavailable'
/** Where a real ad has got to, for the button's wording: fetching it, on screen, or waiting for the server to pay. */
export type AdStage = 'idle' | 'loading' | 'showing' | 'confirming'

/**
 * Takes one ad reward, the way this build can: free for a League Pass holder (not a pack), a stand-in ad in the playtest, or a real
 * rewarded ad on the phone, after which the server is asked again until Google's callback has paid it. `pretending`
 * is true while the stand-in plays.
 */
export function useAdReward(game: GameResponse, reward: AdReward) {
  const config = useGameConfig()
  const client = useQueryClient()
  const [pretending, setPretending] = useState(false)
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<AdStage>('idle')
  const take = useGameAction(() => gameApi.takeAdReward(reward))
  const start = useGameAction(() => gameApi.startAd(reward))

  const used = (state: GameResponse['club']['state'], now: number) => usedToday(state.ads.used[reward], dayIndex(now, config))

  async function run(): Promise<AdRun> {
    setBusy(true)
    try {
      if (game.club.state.idle.hasPass && passSkipsAd(reward)) {
        telemetry.track('ad_started', { reward, via: 'pass' })
        await take.mutateAsync(undefined)
        telemetry.track('ad_rewarded', { reward, via: 'pass' })
        buzz('success')
        return 'paid'
      }
      const mode = adMode()
      if (mode === 'pretend') {
        telemetry.track('ad_started', { reward, via: 'pretend' })
        setPretending(true)
        await sleep(PRETEND_AD_MS)
        setPretending(false)
        await take.mutateAsync(undefined)
        telemetry.track('ad_rewarded', { reward, via: 'pretend' })
        buzz('success')
        return 'paid'
      }
      if (mode !== 'ads')
        return 'unavailable'

      telemetry.track('ad_started', { reward, via: 'ad' })
      setStage('loading')
      const asked = await start.mutateAsync(undefined)
      const before = used(asked.club.state, asked.now)
      const { showRewardedAd } = await import('@ld/native/ads')
      const unit = adUnit()
      const outcome = await showRewardedAd({ adId: unit.id, user: asked.userId, note: asked.note, testing: unit.testing, onShown: () => setStage('showing') })
      if (outcome !== 'watched') {
        telemetry.track('ad_failed', { reward, reason: outcome })
        return outcome
      }
      setStage('confirming')
      // Google tells the server, which pays; ask until it has. (A local api that trusts the phone pays it here.)
      if (import.meta.env.DEV) {
        const trusted = await take.mutateAsync(undefined).catch(() => null)
        if (trusted)
          return 'paid'
      }
      for (let attempt = 0; attempt < CONFIRM_TRIES; attempt++) {
        await sleep(CONFIRM_GAP_MS)
        const now = await gameApi.sync()
        if (now && used(now.club.state, now.now) > before) {
          writeClub(client, now)
          telemetry.track('ad_rewarded', { reward, via: 'ad' })
          buzz('success')
          return 'paid'
        }
      }
      telemetry.track('ad_failed', { reward, reason: 'unconfirmed' })
      return 'confirming'
    }
    catch (error) {
      telemetry.track('ad_failed', { reward, reason: 'error' })
      throw error
    }
    finally {
      setPretending(false)
      setBusy(false)
      setStage('idle')
      void client.invalidateQueries({ queryKey: gameKeys.club() })
    }
  }

  return { run, busy, pretending, stage }
}
