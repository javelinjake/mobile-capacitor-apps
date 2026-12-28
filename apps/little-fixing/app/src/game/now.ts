import type { Room, Save } from '@ld/little-fixing-core'

/**
 * How things stand at this moment. The session and the files it is made of all hold the same one, so what one of them does
 * the others see at once. The save in it is only ever changed by a rule.
 */
export interface Now {
  save: Save
  room: Room
  /** On the bed or a bench with your eyes shut, while the clock runs. */
  isSitting: boolean
  /** A was pressed part way to a tile. It counts on that tile, and no later. */
  wantsPress: boolean
}
