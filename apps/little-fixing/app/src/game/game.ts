import { village } from '@ld/little-fixing-core'
import { useSyncExternalStore } from 'react'
import { haptics } from '@/lib/feedback'
import { playClick } from '@/lib/sounds'
import { createSession } from './session'

/** The one game that is running. It lives outside React and Phaser, so neither can lose it by starting again. */
export const session = createSession({
  village,
  roll: Math.random,
  onFit: () => {
    playClick()
    haptics.buzz('success')
  },
})

export function useShown() {
  return useSyncExternalStore(session.subscribe, session.getShown)
}
