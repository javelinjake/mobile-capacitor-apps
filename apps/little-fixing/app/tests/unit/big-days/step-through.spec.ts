import { describe, expect, it } from 'vitest'
import { stepThrough } from '@/features/big-days/step-through'

/** Three plastics, two more, and two buttons under them. */
const ROWS = [['a', 'b', 'c'], ['d', 'e'], ['turn', 'look']]

describe('the arrows, over things in rows', () => {
  it.each([
    ['ArrowRight', 'c', 'd'],
    ['ArrowLeft', 'd', 'c'],
    ['ArrowDown', 'b', 'e'],
    ['ArrowDown', 'c', 'e'],
    ['ArrowUp', 'look', 'e'],
    ['ArrowUp', 'a', null],
    ['ArrowRight', 'look', null],
    ['ArrowDown', null, 'a'],
    ['Enter', 'a', null],
  ])('%s from %s goes to %s', (key, from, expected) => {
    // 1. Set up: the rows, and the one you are on
    const rows = ROWS

    // 2. Do one thing: press it
    const to = stepThrough(rows, from, key)

    // 3. Check: the one that is there on the screen, or nowhere
    expect(to).toBe(expected)
  })
})
