import type { clocksGame, Save } from '@ld/little-fixing-core'
import { CARVED, clockSays, clockWords, clocksGame as game, listWords, moveWords, villageClocks } from '@ld/little-fixing-core'
import { digits } from '@/world/art/big-days/clocks-forward/parts'

/** What the pages of the Clocks Go Forward say themselves. What each clock says is in `core/src/story/big-days/clocks-forward-game.ts`. */

type Toy = clocksGame.Toy
type AnyClockId = clocksGame.AnyClockId

export const TITLE = 'The Clocks Go Forward'

const COUNTED = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'All nine'] as const
const LEFT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'] as const

/** How many of the nine are on, and how many there are to find. Much Rattling’s is one over, and says so. */
export function countWords(save: Save, put: readonly string[]): string {
  const [on, left] = [game.howManyOn(put), game.stillToFind(save, put).length]
  const over = put.includes(game.EXTRA.id) ? ', and one over' : ''
  const count = `${COUNTED[on]} of the nine ${on === 1 ? 'is' : 'are'} on${over}.`.replace('All nine of the nine', 'All nine')
  return left > 0 ? `${count} ${LEFT[left]} to find.` : count
}

/** All that Arthur can remember about the next one, or about the one after. */
export function clueWords(save: Save, put: readonly string[], which = 0): string | null {
  const left: AnyClockId[] = game.stillToFind(save, put)
  const [first] = left
  if (first)
    return villageClocks[left[which % left.length]!].clue
  return game.hasOneOver(save, put) ? villageClocks[game.EXTRA.id].clue : null
}

const longer = (one: string, other: string) => other.length > one.length ? other : one

/** The most that a clock will ever have to say, at this time of day, so that there is always room for it. */
export function longestAt(toy: Toy, minute: number): string {
  const { looks, says } = villageClocks[toy.id]
  return ['looks', ...Object.keys(says)].map(now => clockSays({ ...toy, says: now }, minute)).reduce(longer, looks)
}

/** Before a clue, when putting one on has put him in mind of the next. */
export const JUST_REMEMBERED = 'Arthur’s just remembered.'
export const LONGEST_CLUE = Object.values(villageClocks).map(({ clue }) => clue).reduce(longer)
export const LONGEST_ON_LIST = [...Object.values(listWords), LONGEST_CLUE].reduce(longer)

/** What there is to see, for somebody who cannot. */
export function pictureWords(toy: Toy, minute: number): string {
  const { id, parts: [first = 0], isOn, luck, moves } = toy
  const shows = clockWords(isOn ? minute : minute - 60)
  const SEEN: Record<AnyClockId, () => string> = {
    'kitchen': () => `The cooker, close to. Its screen says ${shows}. Under that are three round buttons: a bell, a pan and a snowflake. ${isOn ? 'All' : ['None', 'One', 'Two', 'All'][first]} of them lit.`,
    'post-office': () => `The big round clock on the post office wall. It says ${clockWords(game.postOfficeSays(minute, first))}. A sign under it says “FAST ON PURPOSE. P.”`,
    'cafe': () => `A wooden cuckoo clock with a green roof. It says ${shows}. ${first && !isOn ? 'The cuckoo’s out, in a small red hat, looking at you.' : 'Her door’s shut.'}`,
    'flats': () => `Four alarm clocks on a shelf. ${onAlready(toy)}`,
    'allotments': () => `A stone sundial with moss up one side. It’s got ${CARVED[game.OPINIONS[luck[0]!]!]} on the front. ${isOn ? 'The shadow’s come round by an hour.' : 'The shadow’s an hour behind.'}`,
    'station': () => `The departures board. It says THE TIME IS, and then ${isOn ? digits(minute) : `a hole, and then ${digits(minute).split(':')[1]}`}. ${moves.length > 0 ? 'There are flaps on the bench under it.' : ''}`,
    'works': () => `A big blue alarm clock on a crate, next to some running shoes. It says ${clockWords(minute)}.`,
    'arcade': () => `A tall black clock with horns on. Its numbers go round the wrong way. It says ${shows}.`,
    'harbour': () => `A round clock with one hand. The top says HIGH, the bottom says LOW, and the sea’s just under it. ${['No waves', 'One wave', 'Two waves', 'Three waves'][isOn ? game.WAVES : first]} so far.`,
    'much-rattling': () => `The works of the clock in the tower: three brass wheels, a handle, and a slate that says ${85 + first}.`,
  }
  return SEEN[id]().trim()
}

function onAlready({ id, parts }: Toy): string {
  const names = parts.flatMap((isOn, index) => isOn ? [villageClocks[id].moves[game.alarmClock(index)]!.toLowerCase()] : [])
  return names.length === 0 ? 'None of them are on yet.' : names.length === parts.length ? 'All of them are on.' : `On already: ${names.join(', ')}.`
}

/** What is on Arthur’s board, for somebody who cannot see it. */
export function listPicture(put: readonly string[]): string {
  const found = game.CLOCKS.filter(({ id }) => put.includes(id)).map(({ id }) => villageClocks[id].name.toLowerCase())
  return `Arthur, with a clipboard. It’s got nine spaces on it${found.length > 0 ? `, and a drawing in ${found.length} of them: ${found.join(', ')}.` : ', and a question mark in every one.'}`
}

export { clockSays, moveWords }
