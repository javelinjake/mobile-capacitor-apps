import type { Who } from '../rules/types'
import type { Line } from './types'

/** Somebody's voice: `const len = voice('Len')`, then `len('That’s the cricket, that is.')`. */
export const voice = (who: Who) => (words: string): Line => ({ who, words })

/** The game itself. */
export const tell = (words: string): Line => ({ who: null, words })
