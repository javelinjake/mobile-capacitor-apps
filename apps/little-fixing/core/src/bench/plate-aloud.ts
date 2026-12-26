import type { Block } from '../rules/types'
import { isSameWay, waysRound } from './grid'

/** What a screen reader is told about a plate, so that one can be filled without seeing it. */

/** Which way up it is, in the words you would use of a brick. One that is the same every way up has none. */
export function wayUp(block: Block, now: Block): string {
  if (waysRound(block).length === 1)
    return 'The same every way up'
  const up = now[2]
  if (up === Math.min(...block))
    return 'Lying down'
  return up === Math.max(...block) ? 'Standing up' : 'On its side'
}

/** "Lying down, 3 across, 1 deep and 1 high." */
export const wayAloud = (block: Block, now: Block): string => `${wayUp(block, now)}, ${now[0]} across, ${now[1]} deep and ${now[2]} high.`

/** "On the plate, 2 from the left and 1 from the back." Squares are counted from one. */
export function whereAloud(at: { x: number, y: number } | null): string {
  return at ? `On the plate, ${at.x + 1} from the left and ${at.y + 1} from the back.` : 'Beside the plate.'
}

/** What has just happened to one of them, or nothing. `before` is how it was. */
export function movedAloud(name: string, block: Block, before: { now: Block, at: { x: number, y: number } | null }, after: { now: Block, at: { x: number, y: number } | null }): string {
  const isTurned = !isSameWay(before.now, after.now)
  const hasMoved = before.at?.x !== after.at?.x || before.at?.y !== after.at?.y
  if (!isTurned && !hasMoved)
    return ''
  return [`${name}.`, ...isTurned ? [wayAloud(block, after.now)] : [], ...hasMoved ? [whereAloud(after.at)] : []].join(' ')
}
