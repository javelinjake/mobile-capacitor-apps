import { describe, expect, it } from 'vitest'
import { boards } from '../src/bench/boards'
import { isFromAway } from '../src/rules/away'
import { everyPart } from '../src/rules/items'
import { village } from '../src/rules/village'
import { teaches } from '../src/story/bench'
import { wentWrong } from '../src/story/bench-more'
import { goesBackwards } from '../src/story/mistakes'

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

  it('have something for every part that can snap or stick out, from whoever asked for it', () => {
    // 1. Set up: everything with a way up or a drawing, side quests too, and the lens gear, which has both. The ones from away are told on their postcards
    const snaps = everyPart(village).filter(({ id, way }) => way && !isFromAway(id))
    const sticksOut = everyPart(village).filter(({ id, shape }) => shape && !isFromAway(id))

    // 2. Do one thing: find who says it
    const said = [...snaps.map(({ id }) => wentWrong[id]?.snapped?.who), ...sticksOut.map(({ id }) => wentWrong[id]?.['sticks-out']?.who)]

    // 3. Check: twenty-one and thirteen of them, three of those in your own house, each from the person whose thing it is
    expect([snaps.length, sticksOut.length]).toEqual([21, 13])
    expect(said).toEqual([...snaps, ...sticksOut].map(({ who }) => who))
  })

  it('say what happens when each board goes backwards', () => {
    // 1. Set up: every board of pegs, but the four from away, which are told on their postcards
    const names = Object.keys(boards).filter(id => !isFromAway(id))

    // 2. Do one thing: look for a line for each
    const lines = names.map(id => goesBackwards[id]?.words)

    // 3. Check: one each, and no two the same
    expect(lines.filter(Boolean)).toHaveLength(names.length)
    expect(new Set(lines).size).toBe(names.length)
  })
})
