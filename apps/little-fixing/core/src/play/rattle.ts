import type { Thing } from '../places/types'
import type { Rattle } from '../rules/small-things'
import type { Save } from '../rules/types'
import type { FROM_WHERE, HEARD } from '../story/small-things'
import { rooms } from '../places/rooms'
import { smallThingToday, whatRattles } from '../rules/small-things'

/** Finding a rattle by ear. Every wrong thing you put your ear to says how loud it is there, and which way it is coming from. */

export type Loudness = keyof typeof HEARD
export interface Sounds { how: Loudness, from: keyof typeof FROM_WHERE }

/** How many tiles from it still counts as right beside it, and as nearer. */
const [CLOSE, NEARER] = [3, 7]

const lookIn = (thing: Rattle, index: number): Thing => rooms[thing.room].things.find(({ id }) => id === thing.looks[index])!
/** Which of the things in the room this is, or -1. Two rooms can each have a clock, so it is the very same one. */
export const whichLook = (thing: Rattle, pressed: Thing): number => thing.looks.findIndex((_, index) => lookIn(thing, index) === pressed)

function middle({ at }: Thing) {
  const [xs, ys] = [at.map(({ x }) => x), at.map(({ y }) => y)]
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
}

/** What one of them would sound like from beside another. */
export function soundsFrom(thing: Rattle, here: number, there: number): Sounds {
  const [ear, rattle] = [middle(lookIn(thing, here)), middle(lookIn(thing, there))]
  const [across, down] = [rattle.x - ear.x, rattle.y - ear.y]
  const far = Math.hypot(across, down)
  const from = Math.abs(across) >= Math.abs(down) ? (across < 0 ? 'left' : 'right') : (down < 0 ? 'up' : 'down')
  return { how: far <= CLOSE ? 'close' : far <= NEARER ? 'nearer' : 'far', from }
}

/** The first one that it could still be, going by everything you have heard. It knows no more than you do. */
export function mightRattle(save: Save, thing: Rattle): number {
  const right = whatRattles(save, thing)
  const { got } = save.small
  const isSame = (one: Sounds, other: Sounds) => one.how === other.how && one.from === other.from
  return thing.looks.findIndex((_, index) => !got.includes(index) && got.every(heard => isSame(soundsFrom(thing, heard, index), soundsFrom(thing, heard, right))))
}

/** How loud it was at the last thing you listened to today, for the sound of it. Null when you have not, or have found it. */
export function lastHeard(save: Save): Loudness | null {
  const today = smallThingToday(save)
  const last = save.small.got.at(-1)
  return today?.kind === 'rattle' && last !== undefined ? soundsFrom(today, last, whatRattles(save, today)).how : null
}
