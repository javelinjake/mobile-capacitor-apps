import type { Shell } from '@ld/little-fixing-core'
import { SHELL_TAKES } from '@ld/little-fixing-core'

export const SHELL_NAMES = { sand: 'Sand', sea: 'Sea', coral: 'Coral', leaf: 'Leaf', night: 'Night' } as const

/** How each one is earned. */
export function howToEarn({ id, plastic }: Shell): string {
  return id === 'sand' ? `Printed in ${plastic}` : `Fit five things in ${plastic}`
}

/** "Yours from the start", "Yours. In use" or "3 of 5". */
export function howFar({ id, isYours, fitted }: Shell, isInUse: boolean): string {
  if (!isYours)
    return `${fitted} of ${SHELL_TAKES}`
  return isInUse ? 'Yours. In use' : id === 'sand' ? 'Yours from the start' : 'Yours'
}
