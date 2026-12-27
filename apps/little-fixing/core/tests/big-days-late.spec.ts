import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDays, bigDaySoFar, bigDayToDo, hearOf, scenes, setUps, toMakeForADay, village, whoIsIn } from '../src'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

/** Every big day there is so far, and the first day of the year that it falls on. */
const every = Object.keys(setUps).map(id => ({ id, big: bigDays.find(big => big.id === id)!, setUp: setUps[id]! }))
const dayOf = (id: string) => Array.from({ length: 84 }, (_, index) => index + 1).find(day => bigDayToDo(on(day, bigDays.find(big => big.id === id)!.opens))?.big.id === id)!
function on(day: number, minute: number) {
  return saveWith({ day, minute, open: everywhere, hasTicket: true, quests: questsOver, seen: scenes.map(({ id }) => id), fitted: fitted(...village.parts.map(({ id }) => id)) })
}

describe('coming to a big day', () => {
  it.each(every)('at the very last minute still has everybody there when it is over: $id', ({ id, big, setUp }) => {
    // 1. Set up: begun as it closed, with one minute left to finish in
    const [went] = Object.keys(setUp.ends)
    const late = bigDaySoFar(on(dayOf(id), big.closes - 1), id, { went: went! })
    const last = Array.from({ length: 60 }, (_, more) => ({ ...late, minute: big.closes + more })).findLast(save => bigDayToDo(save) !== null)!

    // 2. Do one thing: do your part
    const { save, to } = bigDayDone(village, last, id, { went: went! })

    // 3. Check: it is still the same evening, whoever runs it is there where it ended, and will be for half an hour
    const room = to?.room ?? big.room
    expect(save.day).toBe(last.day)
    for (const minute of [save.minute, save.minute + 29])
      expect(whoIsIn(village, { ...save, minute }, room as 'street').map(({ who }) => who)).toContain(setUp.host)
  })

  it('has nothing to print for it two days before, until somebody has told you there is one', () => {
    // 1. Set up: two days before Christmas dinner, with the star for the Longest Night made already
    const friday = { ...on(54, 10 * 60), bigDays: { 'longest-night': { year: 1, went: 'lit', made: { year: 1, item: 'tree-star' } } } }

    // 2. Do one thing: have somebody mention dinner on Sunday
    const told = hearOf(friday, 'christmas-dinner')

    // 3. Check: the hats were not on the printer, then they were, and by Saturday they are whether anybody said so or not
    expect(toMakeForADay(friday)).toEqual([])
    expect(toMakeForADay(told).map(({ id }) => id)).toEqual(['dinner-hats'])
    expect(toMakeForADay({ ...friday, day: 55 }).map(({ id }) => id)).toEqual(['dinner-hats'])
  })
})
