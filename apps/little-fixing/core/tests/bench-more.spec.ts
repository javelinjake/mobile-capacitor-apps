import { describe, expect, it } from 'vitest'
import { boards } from '../src/bench/boards'
import { village } from '../src/rules/village'
import { teaches } from '../src/story/bench'
import { goesBackwards, wentWrong } from '../src/story/bench-more'

describe('the words for the three skills', () => {
  it('teach each one in three lines, from somebody who is there', () => {
    // 1. Set up: who lives where
    const there = { way: ['Olwen', 'Mr Cole'], shape: ['Arthur', 'Tomasz'], gears: ['Marta', 'Tomasz'] }

    // 2. Do one thing: see who teaches each
    const lessons = [teaches.way, teaches.shape, teaches.gears]
    const who = lessons.map(lines => [...new Set(lines.map(line => line.who))])

    // 3. Check: three lines each, all from one person, who is on the pier, at the station or at the works
    expect(lessons.map(({ length }) => length)).toEqual([3, 3, 3])
    expect(who.map(({ length }) => length)).toEqual([1, 1, 1])
    expect(Object.values(there).every((people, index) => people.includes(who[index]![0]!))).toBe(true)
  })

  it('have something for every repair that can snap or stick out, from whoever asked for it', () => {
    // 1. Set up: the repairs with a way up or a drawing, and the lens gear, which has both
    const snaps = village.parts.filter(({ way }) => way)
    const sticksOut = village.parts.filter(({ shape }) => shape)

    // 2. Do one thing: find who says it
    const said = [...snaps.map(({ id }) => wentWrong[id]?.snapped?.who), ...sticksOut.map(({ id }) => wentWrong[id]?.['sticks-out']?.who)]

    // 3. Check: eight and six of them, each from the person whose thing it is
    expect([snaps.length, sticksOut.length]).toEqual([8, 6])
    expect(said).toEqual([...snaps, ...sticksOut].map(({ who }) => who))
  })

  it('say what happens when each board goes backwards', () => {
    // 1. Set up: every board of pegs
    const names = Object.keys(boards)

    // 2. Do one thing: look for a line for each
    const lines = names.map(id => goesBackwards[id]?.words)

    // 3. Check: one each, and no two the same
    expect(lines.filter(Boolean)).toHaveLength(names.length)
    expect(new Set(lines).size).toBe(names.length)
  })
})
