import type { Pond } from '../games/hook-a-duck'
import type { Prize } from '../games/prizes'
import type { GameId, Save, Village } from '../rules/types'
import type { Outcome, Page } from './outcome'
import { DUCKS, yourDucks } from '../games/ducks'
import { canPlay, GAMES, isWorking, missed, OPENS_WITH, todaysGo } from '../games/goes'
import { RUNS, win } from '../games/prizes'
import { ROOM_OF, whereIs } from '../places/people'
import { afterAGo, bathOf, duckLines, nobodySays, theySay } from '../story/games'
import { lookOf } from './bench'
import { tell } from './outcome'

/**
 * What A does at something you mended that is worth coming back to: the two games on the pier, and the bath with your
 * ducks along the edge of it. It is null at everything else, and there it only says how the thing looks now.
 */

const LABELS: Record<GameId, string> = { 'hook-a-duck': 'Hook a duck', 'claw': 'Have a go on the claw' }
const PAGES: Record<GameId, Page> = { 'hook-a-duck': { kind: 'pond' }, 'claw': { kind: 'claw' } }
/** What is over the bath. */
const BATH = 'shower-bracket'

/** Not while there is something to see to there: that comes first. */
const isDuckBath = (save: Save) => yourDucks(save).length > 0 && !save.asked.includes(BATH)
const gameAt = (part: string): GameId | undefined => GAMES.find(game => OPENS_WITH[game] === part)

/** What A will do there, when it is not to look at it. */
export function doesNow(village: Village, save: Save, part: string): string | null {
  const game = gameAt(part)
  if (game)
    return canPlay(village, save, game) ? LABELS[game] : null
  return part === BATH && isDuckBath(save) ? 'Look at your ducks' : null
}

export function backAt(village: Village, save: Save, part: string): Outcome | null {
  const game = gameAt(part)
  if (game)
    return isWorking(village, save, game) ? atTheGame(village, save, game) : null
  const wrong = lookOf(village, save, part)
  return part === BATH && isDuckBath(save) ? { save, says: tell(...byTheBath(save), ...wrong ? [wrong] : []) } : null
}

/** A go, or after today's, what came of it. Either way, whatever is wrong with what you fitted is there to see first. */
function atTheGame(village: Village, save: Save, game: GameId): Outcome {
  const wrong = lookOf(village, save, OPENS_WITH[game])
  const says = tell(...wrong ? [wrong] : [])
  if (canPlay(village, save, game))
    return { save, says, then: PAGES[game] }
  const looks = afterAGo[game][todaysGo(save, game)?.won ?? 'nothing']
  return { save, says: [...says, ...tell(looks[save.day % looks.length]!)] }
}

/** All of them, and then one by name, turn about. */
function byTheBath(save: Save): string[] {
  const ducks = yourDucks(save)
  const row = ducks.length === DUCKS.length ? bathOf.all : ducks.length === 1 ? bathOf.one : bathOf.some
  return [row, duckLines[ducks[save.day % ducks.length]!.id]]
}

/** Whoever runs it is there to see how you got on, and to say something about it. */
export function isMinded(village: Village, save: Save, game: GameId): boolean {
  return whereIs(village, save, RUNS[game])?.room === ROOM_OF[OPENS_WITH[game]]
}

/** What the page has done: the duck on the hook is yours, or that was a try gone. */
export function hookedOut(village: Village, save: Save, { ducks, caught }: Pick<Pond, 'ducks' | 'caught'>): Outcome {
  return { save: caught === null ? missed(village, save, 'hook-a-duck') : win(village, save, 'hook-a-duck', ducks[caught]!.prize), says: [] }
}

/**
 * What is said as you turn away from it: who the duck is, and then whoever runs it, if they are there. Half way through a
 * go nobody says anything, because there is more of it to come.
 */
export function toldAfter(village: Village, save: Save, game: GameId, prize: Prize | null): Outcome {
  const won = todaysGo(save, game)?.won
  if (!won)
    return { save, says: [] }
  const duck = prize?.kind === 'duck' ? [duckLines[prize.duck]] : []
  const theirs = theySay[game][won]
  return isMinded(village, save, game)
    ? { save, says: [...tell(...duck), { who: RUNS[game], words: theirs[save.day % theirs.length]! }] }
    : { save, says: tell(...duck, nobodySays[game][won === 'nothing' ? 'nothing' : 'won']) }
}
