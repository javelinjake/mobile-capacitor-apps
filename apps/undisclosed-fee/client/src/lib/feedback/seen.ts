import { createSeenFlag } from '@ld/native'

// Things this device shows once (docs/mobile-ux.md, "Feel").

/** The stories strip edging sideways to show it can be swiped. */
export const storyHint = createSeenFlag('uf-story-hint')

/** The how-to-play cards before a player's first question. */
export const howToPlay = createSeenFlag('uf-how-to-play')
