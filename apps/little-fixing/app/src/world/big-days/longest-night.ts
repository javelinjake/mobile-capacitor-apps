import type { RoomId, Save, Who } from '@ld/little-fixing-core'
import type { Moment, Sprite } from '../places/types'
import type { Dressing } from './on-the-day'
import { bigDayOn, bigDays, broughtTo, haveBeenTo, haveToldYou, isDone, isDressedFor, longestNightGame, rooms, setUpOf, village } from '@ld/little-fixing-core'
import { JAR_GLOW, paintJar, paintJarGlow, paintJarsLit, paintJarsOnTheTree, paintLadder, paintTopSmall, TREE } from '../art/big-days/longest-night/on-the-map'
import { onTheDay } from './on-the-day'

/** The Longest Night: a lamp each on the big tree, and one beside everything you ever mended, all over the village. */

const ID = 'longest-night'
const { opens } = bigDays.find(({ id }) => id === ID)!
/** Where the month stands the tree on the street, which is without a star until you see to that. */
const TREE_AT = { x: 366, feet: 92 }
const isOn = (save: Save) => isDressedFor(save, ID)

/** Whose are lit. When it is over, they all are. */
const litOf = (save: Save): Who[] => haveBeenTo(save, ID) ? longestNightGame.NEIGHBOURS : longestNightGame.NEIGHBOURS.filter(who => haveToldYou(save, ID).includes(who))
const inOrder = (save: Save) => litOf(save).map(who => longestNightGame.NEIGHBOURS.indexOf(who)).join(' ')
const named = (look: string): Who[] => look === '' ? [] : look.split(' ').map(index => longestNightGame.NEIGHBOURS[Number(index)]!)

/** Yours, if it was printed in time. Dov’s, if not, and if you never came. Nobody takes it down the day after, so it is not one of the day’s own things. */
function topOf({ save }: Moment): 'star' | 'lobster' | null {
  const isTomorrow = bigDayOn(save.day - 1)?.id === ID
  if (!isOn(save) && !isTomorrow)
    return null
  const isYours = haveToldYou(save, ID).includes(setUpOf(ID)!.host) || haveBeenTo(save, ID, save.day)
  if (isYours)
    return broughtTo(save, ID) ? 'star' : 'lobster'
  return isTomorrow ? 'lobster' : null
}

/** Wherever there is a sky over it, at home and in every village down the line. */
const OUTSIDE: RoomId[] = Object.values(rooms).filter(({ outside }) => outside).map(({ id }) => id)

/** A jar on the ground by each thing you mend, from the front corner of it. One that is in two pieces has one jar. */
function jarsIn(room: RoomId): Sprite[] {
  const seen = new Set<string>()
  return rooms[room].things.flatMap(({ at, use }): Sprite[] => {
    if (use.kind !== 'part' || seen.has(use.part))
      return []
    const { part } = use
    seen.add(part)
    const [left, bottom] = [Math.min(...at.map(({ x }) => x)) * 16, (Math.max(...at.map(({ y }) => y)) + 1) * 16]
    const now = ({ save }: Moment) => isOn(save) && save.minute >= opens && isDone(village, save, part) ? 'jar' : null
    return [
      { name: `big-${ID}-jar-${part}`, sheet: `big-${ID}-jar`, x: left - 1, feet: bottom + 1, looks: { jar: paintJar }, now },
      { name: `big-${ID}-glow-${part}`, sheet: `big-${ID}-glow`, x: left + 2 - JAR_GLOW.across, feet: bottom - 3 + JAR_GLOW.down, looks: { jar: paintJarGlow }, now, isLit: true },
    ]
  })
}

const tree: Sprite[] = [
  onTheDay(ID, 'tree', 22 * 16 + 9, 11 * 16, { before: () => paintLadder(false), after: () => paintLadder(true) }),
  { name: `big-${ID}-jars`, x: TREE_AT.x, feet: TREE_AT.feet + 0.1, looks: look => paintJarsOnTheTree(named(look)), now: ({ save }) => isOn(save) ? inOrder(save) : null },
  { name: `big-${ID}-jars-lit`, x: TREE_AT.x - 6, feet: TREE_AT.feet + 6, looks: look => paintJarsLit(named(look)), now: ({ save }) => isOn(save) ? inOrder(save) : null, isLit: true },
  { name: 'tree-top', x: TREE_AT.x + Math.floor(TREE.width / 2) - 6, feet: TREE_AT.feet - TREE.height + 10, looks: { star: () => paintTopSmall('star'), lobster: () => paintTopSmall('lobster') }, now: topOf, isLit: true },
]

export const longestNight: Dressing = {
  ...Object.fromEntries(OUTSIDE.map(room => [room, jarsIn(room)])),
  street: [...tree, ...jarsIn('street')],
}
