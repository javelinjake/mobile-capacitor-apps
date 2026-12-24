import type { Thrown } from './use-throws'
import { saySpoken } from '@ld/treble-top-core'
import { haptics } from '@/lib/haptics'
import { speak } from '@/lib/services/speech'
import { playSound, playThud } from '@/lib/sounds/sounds'

/** What a dart landing sounds and feels like, and what is said about it. */
export function feelIt({ hit, game }: Thrown, { sayTheScore }: { sayTheScore: boolean }) {
  if (hit.kind === 'miss') {
    playSound('wall')
  }
  else {
    playThud()
    haptics.tick(hit.kind === 'treble' || hit.kind === 'bull' ? 'heavy' : 'light')
  }
  if (game.match.over)
    playSound(game.match.over === 'won' ? 'bell' : 'lost', 0.8)
  if (sayTheScore)
    speak(saySpoken(hit, game.match))
}
