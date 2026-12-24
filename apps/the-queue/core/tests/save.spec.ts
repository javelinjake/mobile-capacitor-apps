import { describe, expect, it } from 'vitest'
import { goOn, LAST_LINES, newSave, reachTheFront, readSave, sayNextLast, startAgain, STEPS, tellTheClerk, tidyWish } from '../src'
import { queueAt } from './queue-at'

const throughStorage = (value: unknown) => readSave(JSON.parse(JSON.stringify(value)))

describe('the save', () => {
  it.each(STEPS)('comes back at the same moment: %s', (step) => {
    // 1. Set up: a save at this step, with something in the clerk's box
    const save = { ...newSave(1_000), step, draft: 'A sit', walked: 0.4, said: [0, 1] }
    // 2. Do one thing: write it down and read it back
    // 3. Check: nothing's changed
    expect(throughStorage(save)).toEqual({ ok: true, value: save })
  })

  it('opens a save from before a setting existed', () => {
    // 1. Set up: a save with no "Buttons on the left"
    const save = JSON.parse(JSON.stringify(newSave(0)))
    delete save.settings.buttonsLeft
    save.settings.plainNumbers = true
    // 2. Do one thing: read it
    const read = readSave(save)
    // 3. Check: it opens, with that setting at how it starts and the others kept
    expect(read.ok && read.value.settings).toMatchObject({ buttonsLeft: false, plainNumbers: true })
  })

  it('leaves a save from a newer version alone, and says when one’s damaged', () => {
    expect(readSave({ ...newSave(0), version: 2 })).toMatchObject({ ok: false, reason: 'future' })
    expect(readSave({ ...newSave(0), queue: { people: 'lots' } })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(readSave(null)).toMatchObject({ ok: false, reason: 'invalid' })
  })
})

describe('the ending', () => {
  const atTheFront = { ...newSave(0), step: 'playing' as const, queue: queueAt({ place: 6, people: 70_000_000, played: 17_820, rumours: ['bus', 'cheese'] }) }

  it('says the five last lines in order, then nothing', () => {
    // 1. Set up: all the way round
    let save = reachTheFront(atTheFront)
    expect(save.step).toBe('round')
    // 2. Do one thing: let everybody speak
    for (let line = 0; line < LAST_LINES.length; line++)
      save = sayNextLast(save)
    // 3. Check: all five, still in the same step, and the next one's silence
    expect(save.said).toEqual([0, 1, 2, 3, 4])
    expect(save.step).toBe('round')
    expect(sayNextLast(save).step).toBe('quiet')
  })

  it('can’t start before they get there', () => {
    const early = { ...newSave(0), step: 'playing' as const }
    expect(reachTheFront(early)).toBe(early)
  })

  it('writes the ticket out from what they typed', () => {
    // 1. Set up: at the counter, with a messy answer
    const save = { ...atTheFront, step: 'clerk' as const, draft: '  A   sit down  ' }
    // 2. Do one thing: That, please
    const after = tellTheClerk(save)
    // 3. Check: one tidy line, how long they waited, and what they thought it was
    expect(after.ticket).toEqual({ wanted: 'A sit down', waited: 17_820, rumours: ['bus', 'cheese'] })
    expect(after.step).toBe('stamp')
    // 4. Check: pressing it twice doesn't make another
    expect(tellTheClerk(after)).toBe(after)
  })

  it('takes 40 letters and no more, and nothing at all is fine', () => {
    expect(tidyWish('x'.repeat(60))).toHaveLength(40)
    expect(tidyWish('   ')).toBe('')
  })

  it('only goes on from the step before', () => {
    const save = { ...atTheFront, step: 'next' as const }
    expect(goOn(save, 'next', 'dark').step).toBe('dark')
    expect(goOn(save, 'dark', 'clerk')).toBe(save)
  })

  it('starts again with the ticket, the purchase and the settings kept', () => {
    // 1. Set up: finished, paid, with sound off
    const ticket = { wanted: 'A sit down', waited: 17_820, rumours: [] }
    const done = { ...atTheFront, step: 'after' as const, ticket, paid: true, offered: true, settings: { ...atTheFront.settings, sound: false } }
    // 2. Do one thing: start again
    const again = startAgain(done, 5_000)
    // 3. Check: three people, and everything that should stay has
    expect(again.queue).toMatchObject({ people: 3, money: 0, bought: [], place: 0, seen: 5_000 })
    expect(again).toMatchObject({ step: 'playing', ticket, paid: true, startedAt: 5_000 })
    expect(again.settings.sound).toBe(false)
  })
})
