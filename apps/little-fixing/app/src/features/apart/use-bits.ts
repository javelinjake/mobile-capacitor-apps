import type { Motion } from './motion'
import type { ApartSound } from '@/lib/sound/small-apart'
import { apart, kerbWords } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { isCalmNow } from '@/lib/use-calm'
import { createMotion } from './motion'
import { heldWords } from './words'

/** The bit of each thing that has a sound nothing else has. */
const ITS_OWN: Record<string, string> = {
  'toaster': 'toast',
  'desk-lamp': 'bulb',
  'cassette-player': 'tape',
  'wind-up-mouse': 'key',
  'alarm-clock': 'bell-left',
  'electric-whisk': 'beater-left',
  'toy-train': 'driver',
  'bread-bin': 'bun',
  'bath-toy': 'plug',
  'reading-light': 'door',
  'joke-box': 'handle',
  'bee-radio': 'dial',
}

function soundOf(thing: apart.Thing, id: string): ApartSound {
  const piece = thing.pieces.find(one => one.id === id)!
  return ITS_OWN[thing.id] === id || ITS_OWN[thing.id] === piece.with ? `apart-${thing.id}` as ApartSound : `apart-${piece.kind}`
}

export interface TakingApart {
  pulls: apart.Pulls
  saying: string
  motion: Motion
  /** Pulls at one piece. It comes off, or it creaks and says why not. */
  tug: (id: string) => void
}

/** What is off so far, and what was said about it. `onPulled` is where it goes into the save, one pull at a time. */
export function useBits(thing: apart.Thing, atFirst: apart.Pulls, onPulled: (id: string) => void): TakingApart {
  const [pulls, setPulls] = useState(atFirst)
  // Two quick taps are two pulls, whether or not the page has been drawn in between.
  const latest = useRef(atFirst)
  const [saying, setSaying] = useState(apart.isInBits(thing, atFirst) ? kerbWords.ALL_OUT : atFirst.length > 0 ? kerbWords.BACK_TO_IT : kerbWords.TAP_ONE)
  const [motion] = useState(() => createMotion(isCalmNow))

  function tug(id: string) {
    const before = latest.current
    const after = apart.pull(thing, before, id)
    if (after === before) {
      motion.hold(id, apart.takeFirst(thing, before, id).map(piece => piece.id))
      sound.play('apart-creak')
      return setSaying(heldWords(thing, before, id))
    }
    const { kind } = thing.pieces.find(piece => piece.id === id)!
    haptics.tick('light')
    sound.play(soundOf(thing, id))
    motion.fly(after.slice(before.length), { kind, isOff: apart.isOff(thing, after, id) })
    latest.current = after
    setPulls(after)
    setSaying(apart.saidOfPull(thing, before, id))
    onPulled(id)
  }

  return { pulls, saying, motion, tug }
}
