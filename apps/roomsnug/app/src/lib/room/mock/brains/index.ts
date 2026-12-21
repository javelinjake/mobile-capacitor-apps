import type { GameKind, GameView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { bootBrain } from './boot'
import { claimBrain } from './claim'
import { doodleBrain } from './doodle'
import { lostBrain } from './lost'
import { minuteBrain } from './minute'
import { normalBrain } from './normal'
import { penaltiesBrain } from './penalties'
import { pictureBrain } from './picture'
import { quizBrain } from './quiz'
import { roastieBrain } from './roastie'
import { soundsBrain } from './sounds'
import { teaBrain } from './tea'
import { waitBrain } from './wait'

/** Each game's pretend players. Only the practice room loads these. */
const BRAINS: { [K in GameKind]: BotBrain<Extract<GameView, { kind: K }>> } = {
  quiz: quizBrain,
  doodle: doodleBrain,
  penalties: penaltiesBrain,
  roastie: roastieBrain,
  wait: waitBrain,
  minute: minuteBrain,
  sounds: soundsBrain,
  normal: normalBrain,
  picture: pictureBrain,
  claim: claimBrain,
  boot: bootBrain,
  tea: teaBrain,
  lost: lostBrain,
}

export const brainOf = (kind: GameKind) => BRAINS[kind] as unknown as BotBrain<GameView>
