import { useMediaQuery, useReducedEffects } from '@ld/react-utils'
import { useSettings } from './save/game'

/**
 * Whether to keep things still. It follows the phone’s own setting until “Less movement” is switched by hand. Wherever this
 * is used, `reduce-effects` is on <html> while it is true, which is what the styles look at.
 */
export function useLessMovement(): boolean {
  const { lessMovement } = useSettings()
  const phoneAsks = useMediaQuery('(prefers-reduced-motion: reduce)')
  return useReducedEffects(lessMovement ?? phoneAsks ? 'on' : 'off')
}
