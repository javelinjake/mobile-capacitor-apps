import type { FieldEvent } from '@ld/mudfest-core'
import { useEffect } from 'react'
import { playPop, playSound, playSplat } from '@/lib/audio'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'

/** A till a second and no more: two hundred people are being served all afternoon. */
const TILL_EVERY_MS = 900
/** The tractor's engine, heard while it works. */
const CHUG_EVERY_MS = 210

/** How everything that happens in the field sounds, and what of it is felt in the hand. */
function feel(event: FieldEvent) {
  switch (event.kind) {
    case 'pop':
      playPop(event.run)
      haptics.tick(event.run > 2 ? 'heavy' : 'medium')
      break
    case 'splat':
      playSplat(event.amount)
      haptics.tick('light')
      break
    case 'flop':
    case 'ride':
      playSound(event.kind, 0.55)
      break
    case 'splosh':
      playSound('splosh')
      haptics.tick('heavy')
      break
    case 'tip':
      playSound('tip', Math.min(1, 0.35 + event.amount * 0.2))
      haptics.tick(event.amount > 1.5 ? 'heavy' : 'medium')
      break
    case 'stuck':
      playSound('stuck', 0.6)
      break
    case 'sign':
      playSound('sign')
      haptics.buzz('warning')
      break
    case 'done':
      playSound('done', 0.7)
      break
    default:
  }
}

/** Sounds and vibration for as long as the gates are open. `running` is false while anything has stopped the clock. */
export function useFieldFeel(live: boolean, running: boolean) {
  useEffect(() => {
    if (!live)
      return
    let till = 0
    return festival.watch((event) => {
      if (event.kind !== 'served')
        return feel(event)
      const now = performance.now()
      if (event.earned > 0 && now - till > TILL_EVERY_MS) {
        till = now
        playSound('served', 0.5)
      }
    })
  }, [live])

  useEffect(() => {
    if (!live || !running)
      return
    const timer = setInterval(() => {
      const tractor = festival.getView().weekend?.tractor
      if (tractor && tractor.path.length > 0)
        playSound('chug', 0.35 + Math.min(0.5, tractor.load * 0.12))
    }, CHUG_EVERY_MS)
    return () => clearInterval(timer)
  }, [live, running])
}
