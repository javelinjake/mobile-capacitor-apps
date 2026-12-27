import { describe, expect, it } from 'vitest'
import { suits } from '../src/check'
import { breakCalled, BREAKS } from '../src/games/breaks'
import { LONGEST_LINE } from '../src/story/types'

describe('the kinds of break', () => {
  it('are four, each with a name and a way to tell that is its own', () => {
    // 1. Set up: what is said about each of them
    const said = BREAKS.map(({ name, tell, next }) => [name, tell, next])

    // 2. Do one thing: look for two that say the same
    const different = said[0]!.map((_, index) => new Set(said.map(words => words[index])).size)

    // 3. Check: there are four of everything, and each can be asked for by its id
    expect(BREAKS.map(({ id }) => id)).toEqual(['worn', 'snapped', 'melted', 'missing'])
    expect(different).toEqual([4, 4, 4])
    expect(BREAKS.map(({ id }) => breakCalled(id))).toEqual(BREAKS)
  })

  it('say what to look for in one line that fits a speech box', () => {
    // 1. Set up: everything written about them
    const lines = BREAKS.flatMap(({ name, tell, next }) => [name, tell, next])

    // 2. Do one thing: read them the way the check does
    const wrong = lines.filter(words => words.length > LONGEST_LINE || /['"`—–]/.test(words))

    // 3. Check: none is too long, and none has a straight quote or a dash in it
    expect(wrong).toEqual([])
  })

  it('never send you to a plastic for the same reason twice', () => {
    // 1. Set up: a clue to each break, in the words the repairs use
    const clues = { worn: 'It rubs on the spindle', snapped: 'It gets pulled', melted: 'Boiling water goes past it' }

    // 2. Do one thing: see which plastic each clue points at
    const points = Object.entries(clues).map(([id, clue]) => ({ id, plastic: suits(clue)[0]! }))

    // 3. Check: what a break says to use next time names that plastic, and a bit that is only missing names none of them
    for (const { id, plastic } of points)
      expect(breakCalled(id as keyof typeof clues).next).toContain(plastic)
    expect(breakCalled('missing').next).not.toMatch(/PLA|PETG|TPU|ASA|Nylon/)
  })
})
