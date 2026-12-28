import type { apart, Direction } from '@ld/little-fixing-core'

/** From one thing to the next with the arrow keys. */

const WAY: Record<Direction, readonly [across: number, down: number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const KEYS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
export const directionOf = (key: string): Direction | undefined => KEYS[key]

/** Along a row of things and round again. The first press only shows where you are. */
export function nextAlong<Id extends string>(row: readonly Id[], from: Id | null, direction: Direction): Id {
  const step = direction === 'right' || direction === 'down' ? 1 : -1
  return from ? row[(row.indexOf(from) + step + row.length) % row.length]! : row[0]!
}

export interface Placed { id: string, at: apart.Box }
const middle = ([x, y, width, height]: apart.Box) => [x + width / 2, y + height / 2] as const

/**
 * The nearest that way, where a step to the side counts for more than a step forwards. With nothing that way it goes on to
 * the next one down the list, and round again, so there is nowhere the arrows cannot reach.
 */
export function nextOver(things: readonly Placed[], from: string | null, direction: Direction): string | null {
  const here = things.find(({ id }) => id === from)
  if (!here)
    return things[0]?.id ?? null
  const [x, y] = middle(here.at)
  const [across, down] = WAY[direction]
  const near = things.filter(({ id }) => id !== here.id).flatMap(({ id, at }) => {
    const [left, top] = [middle(at)[0] - x, middle(at)[1] - y]
    const [forwards, sideways] = [left * across + top * down, Math.abs(left * down) + Math.abs(top * across)]
    return forwards > 1 ? [{ id, far: forwards + sideways * 2 }] : []
  }).toSorted((a, b) => a.far - b.far)
  if (near[0])
    return near[0].id
  const step = direction === 'right' || direction === 'down' ? 1 : -1
  return things[(things.indexOf(here) + step + things.length) % things.length]!.id
}
