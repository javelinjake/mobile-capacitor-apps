import type { Block, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { answerQuest, decodeSave, find, findQuest, finishMaking, fit, isOver, isTakenAway, village } from '../src'
import { nightsAfter, readyFor } from './quest-player'
import { withDrawings } from './save-with'

/** What a side quest has sent off for good, out to sea or off on a wrist, is nobody’s to mend and nobody’s to do again. */

/** Every answer that takes something away, by its quest and the part that goes. */
const gone = village.quests.list.flatMap(({ id, steps, takenAwayBy = [] }) =>
  takenAwayBy.flatMap(answer => steps.flatMap(step => step.kind === 'make' ? [{ id, part: step.part, answer }] : [])))

/** Fitted today in the wrong plastic, and all that is left is to choose. */
function atTheChoice(id: string, part: string): Save {
  const { steps } = findQuest(village, id)!
  const ready = readyFor(id)
  const making: Save = {
    ...ready,
    quests: { ...ready.quests, [id]: { step: steps.findIndex(({ kind }) => kind === 'make'), day: ready.day } },
    asked: [part],
    measured: [part],
    carrying: [{ part, plastic: find(village, part).plastic === 'PLA' ? 'PETG' : 'PLA' }],
  }
  return finishMaking(village, fit(village, making, part, 0), part)
}

describe('something that has gone off for good', () => {
  it.each(gone)('never splits, though it went in the wrong plastic: $part, once you have said “$answer”', ({ id, part, answer }) => {
    // 1. Set up: it is in, it will give way in a day or two, and you have not chosen yet
    const save = atTheChoice(id, part)

    // 2. Do one thing: choose, and let ten nights go by
    const after = answerQuest(village, save, id, answer)
    const mornings = nightsAfter(after, 10)

    // 3. Check: it was going to split, and nobody ever asks for another
    expect(save.cracks.map(crack => crack.part)).toEqual([part])
    expect([isOver(after, findQuest(village, id)!), isTakenAway(village, after, part)]).toEqual([true, true])
    expect(mornings.flatMap(({ asked }) => asked)).not.toContain(part)
    expect(mornings.at(-1)!.cracks).toEqual([])
  })

  it.each(gone)('takes the one you were making again with it: $part, once you have said “$answer”', ({ id, part, answer }) => {
    // 1. Set up: you walked off to think, and did it again: it is in the notebook, on a printer, on the shelf and in your hand
    const spare = { part, plastic: find(village, part).plastic }
    const save: Save = {
      ...atTheChoice(id, part),
      asked: [part],
      found: [part],
      printers: [{ id: 'printer-1', kind: 'small', job: { ...spare, left: 20, takes: 40 } }],
      shelf: [spare],
      carrying: [spare],
    }

    // 2. Do one thing: choose
    const after = answerQuest(village, save, id, answer)

    // 3. Check: there is nothing left to do about it, and nothing in your hand with nowhere to go
    expect([after.asked, after.found, after.shelf, after.carrying, after.printers[0]!.job]).toEqual([[], [], [], [], null])
    // What you made is still in the calendar, on the day you made it.
    expect(after.fitted[part]).toEqual(save.fitted[part])
  })

  it.each(gone)('comes off a plate and leaves the rest of it alone: $part, once you have said “$answer”', ({ id, part, answer }) => {
    // 1. Set up: another one shares a plate with a thing for the stall, on the printer, in the queue, and on a plate by itself behind them
    const spare = { part, plastic: 'PLA' as const }
    const clips = { part: 'cable-clips', plastic: 'PLA' as const, for: 'stall' }
    const on = [spare, clips].map((print, y) => ({ print, x: 0, y, block: [1, 1, 1] as Block }))
    const things = on.map(({ print, ...spot }) => ({ item: print.part, ...('for' in print ? { for: 'stall' } : {}), ...spot }))
    const save: Save = {
      ...atTheChoice(id, part),
      asked: [part],
      printers: [{ id: 'printer-1', kind: 'small', job: { ...spare, left: 20, takes: 40, plate: on } }],
      plates: [{ id: 'plate-1', kind: 'small', plastic: 'PLA', things }, { id: 'plate-2', kind: 'small', plastic: 'PLA', things: things.slice(0, 1) }],
    }

    // 2. Do one thing: choose
    const after = answerQuest(village, save, id, answer)

    // 3. Check: the clips go on printing and stay in the queue, and nothing is waiting with nothing on it
    expect(after.printers[0]!.job).toEqual({ ...clips, left: 20, takes: 40, plate: [on[1]] })
    expect(after.plates).toEqual([{ ...save.plates[0], things: [things[1]] }])
  })

  it.each(gone)('is let go when a village that had it to do again is opened: $part, once you have said “$answer”', ({ id, part, answer }) => {
    // 1. Set up: a village as this used to leave it, with the thing long gone and the job back in the notebook
    const spare = { part, plastic: find(village, part).plastic }
    const chosen = withDrawings(answerQuest(village, atTheChoice(id, part), id, answer))
    const stored: Save = { ...chosen, asked: [part], cracks: [{ part, day: chosen.day + 2 }], carrying: [spare], shelf: [spare] }

    // 2. Do one thing: open it
    const read = decodeSave(village, JSON.parse(JSON.stringify(stored)))

    // 3. Check: the very village you should have had
    expect(read).toEqual({ ok: true, value: chosen })
  })

  it('leaves alone what is still there to be mended', () => {
    // 1. Set up: the same bottle, stopped with the wrong plastic
    const save = atTheChoice('the-bottle', 'bottle-stopper')

    // 2. Do one thing: keep it on the boat, and let ten nights go by
    const mornings = nightsAfter(answerQuest(village, save, 'the-bottle', 'keep'), 10)

    // 3. Check: Mags asks for another stopper when it splits, because the bottle is still hers to look after
    expect(mornings.at(-1)!.asked).toContain('bottle-stopper')
  })
})
