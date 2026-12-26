import type { Shown } from './shown'
import type { haptics } from '@/lib/feedback'
import { tookOffTheSand } from './noticing'

/** Watches a game, and lets you feel it when something comes up off the sand. It changes nothing. */
export function feel({ getShown, subscribe }: { getShown: () => Shown, subscribe: (listener: () => void) => () => void }, buzzer: Pick<typeof haptics, 'tick' | 'buzz'>): () => void {
  let before = getShown().save
  return subscribe(() => {
    const now = getShown().save
    const found = tookOffTheSand(before, now)
    before = now
    // One to keep is worth more than a bit of rope.
    if (found === 'find')
      buzzer.buzz('success')
    else if (found)
      buzzer.tick('light')
  })
}
