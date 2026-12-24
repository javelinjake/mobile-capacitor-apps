import type { Scoop } from '@ld/high-tide-core'
import type { Play } from './use-play'
import type { Dug } from '@/lib/tide/session'
import { useEffect, useRef } from 'react'
import { haptics } from '@/lib/haptics'
import { CALM, calmDepthOf, seaLoudness } from '@/lib/sounds/sea'
import { playSound, setSea } from '@/lib/sounds/sounds'

/** What a tide and a spade sound and feel like. */
export function useNoises({ onMoment, getTide, view: { phase, ending } }: Play) {
  const calm = useRef(0)

  useEffect(() => {
    if (phase === 'digging') {
      calm.current = calmDepthOf(getTide())
      setSea(CALM)
    }
  }, [getTide, phase])
  useEffect(() => () => setSea(0), [])

  useEffect(() => onMoment((moment) => {
    if (moment === 'hit')
      haptics.tick('heavy')
    if (moment === 'slump')
      playSound('slump')
  }), [onMoment])

  useEffect(() => {
    if (!ending)
      return
    setSea(CALM)
    if (ending.left > 0) {
      playSound('star')
      haptics.buzz('success')
      return
    }
    playSound('fall')
    haptics.buzz('error')
  }, [ending])

  return {
    /** Call with every picture of the tide. */
    follow: () => setSea(seaLoudness(getTide(), calm.current)),
    dug(result: Dug, { dig }: Scoop) {
      if (result !== 'dug')
        return
      playSound(dig ? 'scrape' : 'pat')
      haptics.tick('light')
    },
  }
}
