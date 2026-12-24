import type { AdOutcome } from '@ld/native/ads'
import { neighbourFetches, neighbourTerms, straysOut } from '@ld/thatll-do-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { today } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { game, useSave } from '@/lib/save/game'
import { hasAds, watchOneAd } from '@/lib/services/ads'
import { telemetry } from '@/lib/services/telemetry'
import { playSound } from '@/lib/sounds/sounds'

type Terms = 'bought' | 'free' | 'ad'

/** What the neighbour wants for going. Where there are no adverts to watch, he never wants anything. */
function useTerms(): Terms {
  const terms = neighbourTerms(useSave(), today())
  if (terms === 'always')
    return 'bought'
  return terms === 'today' || !hasAds() ? 'free' : 'ad'
}

/** Sends the neighbour out for the strays of the field just finished, once. */
export function useNeighbour() {
  const save = useSave()
  const toast = useToast()
  const terms = useTerms()
  const [isOut, setOut] = useState(false)
  const [fetched, setFetched] = useState(0)
  const strays = straysOut(save)

  function fetchThem(how: Terms | 'no-ad-loaded') {
    telemetry.track('neighbour_used', { field: save.last?.id ?? 0, strays, how })
    game.change(now => neighbourFetches(now, today()))
    setFetched(strays)
    haptics.buzz('success')
    playSound('ewe', 0.6, { pan: 0.3 })
  }

  async function ask() {
    if (isOut || strays === 0)
      return
    if (terms !== 'ad') {
      fetchThem(terms)
      return
    }
    setOut(true)
    const outcome: AdOutcome = await watchOneAd()
    setOut(false)
    // Closed early, so it was not watched. If none would load that is not the player's fault, and he goes anyway.
    if (outcome === 'closed')
      toast.push('He only goes once the ad’s finished.')
    else
      fetchThem(outcome === 'watched' ? 'ad' : 'no-ad-loaded')
  }

  return {
    strays,
    isOut,
    fetched,
    ask: () => void ask(),
    /** Under the words on the button. */
    second: terms === 'ad' ? 'Watch one ad' : terms === 'free' && hasAds() ? 'Free today' : undefined,
    /** Under all the buttons. */
    foot: terms === 'ad' ? 'Once a day he’ll go without the ad.' : terms === 'free' && hasAds() ? 'The next one today takes an ad.' : '',
  }
}
