import { usePrefersReducedMotion, useReducedEffects } from '@ld/react-utils'
import { useSettings } from './save/game'

/**
 * Whether to keep things still. It follows the phone’s own setting until the player ticks or unticks “Less movement”
 * themselves. Wherever this is used, `reduce-effects` is on <html> while it is true, which is what the styles look at.
 */
export function useLessMovement(): boolean {
  const { lessMovement } = useSettings()
  const phoneAsks = usePrefersReducedMotion()
  return useReducedEffects(lessMovement ?? phoneAsks ? 'on' : 'off')
}
