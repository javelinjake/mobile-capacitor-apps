import type { longTableGame, Who } from '@ld/little-fixing-core'
import { longTableGame as game } from '@ld/little-fixing-core'

/** What the page of the Long Table says. Everybody’s own words are in `core/src/story/big-days/long-table.ts`. */

type TableId = longTableGame.TableId

/** Whose each one is, or was. */
const NAMES: Record<TableId, string> = {
  kitchen: 'Len’s kitchen table',
  cafe: 'one from the café',
  desk: 'Pat’s old desk',
  potting: 'a potting bench',
  vice: 'your workbench',
  barrel: 'a barrel with a door on it',
  crates: 'two apple crates',
  card: 'a card table',
  trestle: 'the tram’s own trestle',
  sewing: 'Bex’s sewing machine',
  ironing: 'an ironing board',
  school: 'Wren’s school desk',
}

export const TITLE = 'The Long Table'
export const nameOf = (id: TableId) => NAMES[id]
const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`
const COUNTED = ['no', 'one', 'two', 'three', 'four'] as const
export const ringsWords = (count: number) => `${count} ${count === 1 ? 'ring' : 'rings'}`

export const START = 'Eight tables, twelve rings, and a quay on the slant. Raise the low ones until a marble won’t roll.'

/** The app was shut half way, and there is a stretch of quay still to do. */
export const AS_YOU_LEFT_IT = 'It’s all as you left it. Nobody’s moved a thing. Fitz has leaned on one, and he’s sorry.'

const THAN = { higher: 'lower than', lower: 'higher than', level: 'level with' } as const

/** "Table 3 is a card table, on two rings. It’s lower than 2, and level with 4." Everything the eye can see, said. */
export function atTable(row: longTableGame.TableRow, rings: longTableGame.RingsUnder, at: number): string {
  const { left, right } = game.besideIt(game.topsOf(row, rings), at)
  const beside = [left && `${THAN[left]} ${at}`, right && `${THAN[right]} ${at + 2}`].filter(words => words !== null)
  const under = rings[at]! === 0 ? '' : `, on ${COUNTED[rings[at]!]} ${rings[at] === 1 ? 'ring' : 'rings'}`
  return `Table ${at + 1} is ${NAMES[row.tables[at]!]}${under}. It’s ${beside.length === 2 && left === right ? `${THAN[left!]} both sides` : beside.join(', and ')}.`
}

export const NO_MORE_RINGS = 'That’s all twelve out. You’ll have to take one from somewhere else.'
export const NO_MORE_HERE = 'Four’s as many as Noor will allow under one table. She has a card about it.'
export const ROLLING = 'Off it goes.'

/** Where the marble went, and where it stopped. */
export function marbleWords(from: number, to: number, isLevelNow: boolean): string {
  if (isLevelNow)
    return 'It doesn’t move. It sits there, being a marble. That’s every table level.'
  const stopped = Math.round(to)
  if (stopped === from)
    return `It rocks a bit, and stays by table ${from + 1}. That’s lower than what’s next to it, or level.`
  return `It ran ${stopped > from ? 'right' : 'left'} and stopped by table ${stopped + 1}. That’s the low bit.`
}

export const POURING = 'Mags lets go of the jug.'

/** How the gravy did, before anybody has said anything. */
export function pouredWords({ at, isOver }: longTableGame.Poured, isLevelNow: boolean, guests: readonly (Who | null)[], bet: number): string {
  if (isLevelNow)
    return 'It goes all the way along, past everybody, and stops at the last plate. Not a drop out of it.'
  if (isOver)
    return 'Downhill all the way, faster and faster, and off the end. Nobody’s ever seen a jug wave before.'
  const who = guests[at] ? `right in front of ${guests[at]}` : 'right in front of somebody down for the day'
  return `It gets as far as table ${at + 1}, meets the hill, and lies down ${who}.${at === bet ? ' That’s Kit’s table!' : ''}`
}

export const LONGEST = 'Downhill all the way, faster and faster, and off the end. Nobody’s ever seen a jug wave before. And that.'

export const betWords = (bet: number) => `Kit says the gravy will stop at table ${bet + 1}. There’s a flag on it.`

/** The whole row, for somebody who cannot see it. */
export function pictureWords(tops: readonly number[], rings: longTableGame.RingsUnder): string {
  const heights = tops.map((top, index) => `${index + 1} ${top === 0 ? 'level' : `${ringsWords(Math.abs(top))} ${top > 0 ? 'too high' : 'low'}`}`)
  return capital(`the row from the side, with the sea behind it. Against the tallest: table ${heights.join(', ')}. ${ringsWords(game.ringsLeft(rings))} left.`)
}
