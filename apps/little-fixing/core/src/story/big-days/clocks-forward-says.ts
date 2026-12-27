import type { Toy } from '../../games/clocks-forward'
import { clockWords as timeWords } from '../../clock'
import { COOKER_BUTTONS, cuckoosAt, nextMove, OPINIONS, postOfficeSays } from '../../games/clocks-forward'
import { CARVED, villageClocks } from './clocks-forward-game'

/** What a clock says with the time in it, and with whatever is different about it this year. */

const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times', 'ten times', 'eleven times', 'twelve times']
const COOKER_WORDS: Record<typeof COOKER_BUTTONS[number], string> = { bell: 'bell', pan: 'pan', flake: 'snowflake' }

/** The hour on a clock face, or on a flap: 13:20 is “1”. */
export const hourOf = (minute: number): string => `${(Math.floor(minute / 60) + 11) % 12 + 1}`

function fillIn(words: string, toy: Toy, minute: number): string {
  const { id, parts: [first = 0], luck } = toy
  const filled: Record<string, string> = {
    now: timeWords(minute),
    hour: hourOf(minute),
    old: hourOf(minute - 60),
    times: TIMES[cuckoosAt(minute)]!,
    ...id === 'post-office' && { says: timeWords(postOfficeSays(minute, first)) },
    ...id === 'flats' && { next: villageClocks[id].moves[nextMove(toy) ?? ''] ?? '' },
    ...id === 'kitchen' && { order: luck.map(index => COOKER_WORDS[COOKER_BUTTONS[index]!]).join(', ') },
    ...id === 'allotments' && { carved: CARVED[OPINIONS[luck[0]!]!]! },
  }
  return words.replace(/\{(\w+)\}/g, (_, name: string) => filled[name] ?? '')
}

/** What there is to say about it now. */
export function clockSays(toy: Toy, minute: number): string {
  const { looks, says } = villageClocks[toy.id]
  return fillIn(toy.says === 'looks' ? looks : says[toy.says]!, toy, minute)
}

/** What is on the button for something you can do to it. */
export const moveWords = (toy: Toy, move: string, minute: number): string => fillIn(villageClocks[toy.id].moves[move]!, toy, minute)
