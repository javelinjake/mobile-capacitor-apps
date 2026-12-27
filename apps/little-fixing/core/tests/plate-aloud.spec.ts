import { describe, expect, it } from 'vitest'
import { movedAloud, wayAloud, whereAloud } from '../src/bench'

describe('a plate, for somebody who cannot see it', () => {
  it('says which way up a block is, in words you would use of a brick', () => {
    // 1. Set up: one with three different sides, each way up, and a cube
    const ways = [[3, 2, 1], [3, 1, 2], [2, 1, 3]] as const

    // 2. Do one thing: say each of them
    const said = [...ways.map(now => wayAloud([3, 2, 1], [...now])), wayAloud([2, 2, 2], [2, 2, 2])]

    // 3. Check: lying down, on its side, standing up, and nothing to choose between for the cube
    expect(said).toEqual([
      'Lying down, 3 across, 2 deep and 1 high.',
      'On its side, 3 across, 1 deep and 2 high.',
      'Standing up, 2 across, 1 deep and 3 high.',
      'The same every way up, 2 across, 2 deep and 2 high.',
    ])
  })

  it('says where a block is, counting from one, and only what has changed about it', () => {
    // 1. Set up: a handle beside the plate, put on it, and then turned where it is
    const beside = { now: [4, 1, 1] as [number, number, number], at: null }
    const on = { ...beside, at: { x: 0, y: 2 } }
    const turned = { ...on, now: [1, 4, 1] as [number, number, number] }

    // 2. Do one thing: say each change, and no change at all
    const said = [[beside, on], [on, turned], [on, on]].map(([before, after]) => movedAloud('Gate handle', [4, 1, 1], before!, after!))

    // 3. Check: only the place, only the way, and nothing
    expect(said).toEqual([
      'Gate handle. On the plate, 1 from the left and 3 from the back.',
      'Gate handle. Lying down, 1 across, 4 deep and 1 high.',
      '',
    ])
    expect(whereAloud(null)).toBe('Beside the plate.')
  })
})
