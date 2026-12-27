import type { pancakeGame } from '@ld/little-fixing-core'
import { pancakeGame as game, LANDS_ON, obstacleWords, raceWords, rivalWords } from '@ld/little-fixing-core'

/** What the page of the Pancake Race says itself. What people say about each mark is in `core/src/story/big-days/pancake-race-game.ts`. */

type Mark = pancakeGame.Mark
type Flip = pancakeGame.Flip

export const TITLE = 'The Pancake Race'
export const HOW = { run: 'Run it, and catch each one as it comes down. Walk it, and only say how high.', steady: 'Walk it, and only say how high. Run it, if you want to catch each one yourself.', calm: 'Walk it, and say how high each one goes.' }

export const START = `Arthur: ${raceWords.start}`
export const WALKS = `Marta: ${raceWords.walk}`
export const sunitaSays = (what: 'tooSoon' | 'chalk') => `Sunita: ${raceWords[what]}`

/** What came of the flip at this mark. */
export const cameOf = ({ obstacle }: Mark, flip: Flip) => flip === 'held' ? raceWords.held : obstacleWords[obstacle][flip === 'clean' ? 'well' : 'dropped']
/** And whoever else has dropped theirs there, in small letters. A different thing next year. */
export const meanwhile = ({ drops }: Mark, year: number) => drops ? rivalWords[drops]![year % 2]! : 'Marta hasn’t looked down once.'

export const homeWords = (went: string) => raceWords[went as 'second' | 'third' | 'fifth' | 'last']

const COUNTED = ['No', 'One', 'Two', 'Three', 'Four', 'Five']
/** Under the picture: which one is next, and how it has gone. */
export function soFarWords(flips: readonly Flip[]): string {
  const dropped = flips.filter(flip => flip === 'dropped').length
  const next = flips.length < 5 ? `Flip ${flips.length + 1} of 5` : 'All five done'
  return dropped > 0 ? `${next}. ${COUNTED[dropped]} dropped.` : `${next}.`
}

const longer = (one: string, other: string) => other.length > one.length ? other : one
/** The most there will ever be to say, so that there is always room for it. */
export const LONGEST = [
  START,
  ...Object.values(raceWords),
  ...Object.values(obstacleWords).flatMap(({ ahead, well, dropped }) => [ahead, well, dropped]),
  ...LANDS_ON.map(([, says]) => says),
].reduce(longer)
export const LONGEST_SMALL = [HOW.run, HOW.steady, WALKS, raceWords.allWalk, ...Object.values(rivalWords).flat()].reduce(longer)

/** What there is to see, for somebody who cannot. */
export function pictureWords(race: { gone: number, flips: readonly Flip[] }, course: readonly Mark[], went: string): string {
  const place = ['first', 'second', 'third', 'fourth', 'fifth', 'last'][game.placeOf(went) - 1]
  const mark = course[race.flips.length]
  const where = race.gone >= game.FINISH ? 'over the finishing line' : race.gone > game.COURSE.out ? 'on the way back, along the front' : 'going up the high street'
  return `Six people with pancakes in pans, ${where}. Marta is in front, and you are ${place}.${mark ? ` At the next chalk mark: ${obstacleWords[mark.obstacle].ahead}` : ''}`
}
