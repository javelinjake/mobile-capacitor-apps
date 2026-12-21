import type { Rng } from '@ld/utils/random/rng'
import type { GameConfig } from './config'
import type { BootContent } from './games/boot/types'
import type { ClaimContent } from './games/claim/types'
import type { LostContent } from './games/lost/types'
import type { MinuteContent } from './games/minute/types'
import type { NormalContent } from './games/normal/types'
import type { PictureContent } from './games/picture/types'
import type { RoastieContent } from './games/roastie/types'
import type { SoundsContent } from './games/sounds/types'
import type { WaitContent } from './games/wait/types'
import type { PackId, Room, ThemeId } from './types'
import { createRng } from '@ld/utils/random/rng'

/** A quiz question as the server holds it. The answer never leaves the server before the reveal. */
export interface Question {
  id: string
  pack: PackId
  text: string
  options: string[]
  /** The category it belongs to, such as `geography`. */
  category: string
  /** Index of the right option. */
  answer: number
}

export interface PackInfo {
  id: PackId
  title: string
  /** Free packs need no unlock. */
  free: boolean
  /** The categories its questions fall in, for the host's choice. */
  categories: string[]
}

/** The data the rules read. The room server builds it from the content package; tests pass their own. */
export interface Content {
  packs: PackInfo[]
  /** Every question of a pack. */
  questions: (packId: PackId) => Question[]
  /** Preset drawing prompts. Players never type one. */
  prompts: string[]
  /** The third Doodle Relay award, named by the theme. */
  award3: (themeId: ThemeId) => string
  /** Each game's own decks. Secret ones (missions, briefs) never reach a live build of the app. */
  games: GameContent
}

export interface GameContent {
  roastie: RoastieContent
  wait: WaitContent
  minute: MinuteContent
  sounds: SoundsContent
  normal: NormalContent
  picture: PictureContent
  claim: ClaimContent
  boot: BootContent
  lost: LostContent
}

/** What every rule is given: the server's clock, the numbers and the content. */
export interface Ctx {
  now: number
  config: GameConfig
  content: Content
}

/** The words a refused action shows the player. */
export const ERRORS = {
  'room-ended': 'This room has ended. Start a new one.',
  'room-full': 'This room is full.',
  'kicked': 'The host removed you from this room.',
  'banned': 'You can\'t join rooms on this device.',
  'must-agree': 'Tick the box to say you\'re 18 or over and will follow the room rules.',
  'bad-name': 'Try a different name.',
  'counter-taken': 'That counter was just taken.',
  'not-in-room': 'You\'re not in this room. Join again.',
  'not-host': 'Only the host can do that.',
  'not-now': 'That can\'t be done right now.',
  'need-players': 'This game needs more players.',
  'pack-locked': 'That pack is locked. Unlock it for the room first.',
  'unknown-player': 'That player isn\'t in the room.',
  'wont-fit': 'That won\'t fit there. Try somewhere else.',
  'bad-drawing': 'That drawing couldn\'t be sent. Try again.',
  'bad-message': 'Something went wrong. Try again.',
  'slow-down': 'Slow down a little.',
} as const

export type ErrorCode = keyof typeof ERRORS

/** A refused action. The room is unchanged, and the sender is told why. */
export class RoomError extends Error {
  readonly code: ErrorCode
  constructor(code: ErrorCode) {
    super(ERRORS[code])
    this.name = 'RoomError'
    this.code = code
  }
}

/**
 * The next independent roll for this room. The room carries a seed and a counter, so the same room replays the same
 * way, and adding a roll in one place never shifts another's sequence.
 */
export function roll(room: Room, label: string): { rng: Rng, room: Room } {
  return { rng: createRng(`${room.seed}:${room.rolls}:${label}`), room: { ...room, rolls: room.rolls + 1 } }
}
