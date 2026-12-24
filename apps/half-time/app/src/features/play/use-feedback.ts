import type { Band, Day, Grid } from '@ld/half-time-core'
import type { Phase } from './use-play'
import { bandOf } from '@ld/half-time-core'
import { useEffect, useRef, useState } from 'react'
import { haptics } from '@/lib/haptics'
import { useSettings } from '@/lib/save/game'
import { speak, stopSpeaking } from '@/lib/services/speech'
import { telemetry } from '@/lib/services/telemetry'
import { cutHum, followEvening, playSound, startEvening, stopEvening } from '@/lib/sounds/sounds'
import { bandWords } from './play-words'

/** A needle hovering on a line would otherwise never stop talking. In seconds of play. */
const SAYS_AT_MOST_EVERY = 2.5

/**
 * Everything about a day that is heard, felt or read out: the hum, a buzz as frequency falls too low, a town going dark.
 * Returns the last thing worth saying to a screen reader.
 */
export function useFeedback(day: Day, grid: Grid, phase: Phase): string {
  const isRunning = phase === 'running'
  const { speak: isSpoken } = useSettings()
  const before = useRef(grid)
  const lastSaid = useRef<{ band: Band, second: number }>({ band: bandOf(grid.hertz), second: Number.NEGATIVE_INFINITY })
  const [said, setSaid] = useState('')

  useEffect(() => {
    if (!isRunning)
      return
    startEvening()
    return () => {
      stopEvening()
      stopSpeaking()
    }
  }, [isRunning])

  useEffect(() => {
    if (isRunning)
      followEvening(day, grid)
  }, [day, grid, isRunning])

  useEffect(() => {
    const last = before.current
    before.current = grid
    if (grid.totals.blackouts > last.totals.blackouts) {
      cutHum()
      playSound('dark')
      haptics.buzz('error')
      if (last.totals.blackouts === 0)
        telemetry.track('first_blackout', { day: day.id, second: Math.round(grid.second) })
    }
    else if (grid.dark.length < last.dark.length) {
      playSound('back', 0.6)
    }
    if (grid.windOffUntil > last.windOffUntil)
      playSound('trip')
    if (bandOf(grid.hertz) === 'low' && bandOf(last.hertz) !== 'low')
      haptics.buzz('warning')
  }, [day, grid])

  useEffect(() => {
    const band = bandOf(grid.hertz)
    const { band: lastBand, second } = lastSaid.current
    if (!isRunning || band === lastBand || grid.second - second < SAYS_AT_MOST_EVERY)
      return
    lastSaid.current = { band, second: grid.second }
    const words = bandWords(band, grid.hertz)
    setSaid(words)
    if (isSpoken)
      speak(words)
  }, [grid, isRunning, isSpoken])

  return said
}
