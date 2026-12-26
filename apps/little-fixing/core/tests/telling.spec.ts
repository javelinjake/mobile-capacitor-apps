import { describe, expect, it } from 'vitest'
import { printJob, ticketBought } from '../src/play/doing'
import { playScene, sceneIn, starOf, whoCarries } from '../src/play/scenes'
import { firstTime, wake } from '../src/play/waking'
import { sleep } from '../src/rules/day'
import { allHeard } from '../src/rules/house'
import { village } from '../src/rules/village'
import * as told from '../src/story/told'
import { everywhere, fitted, saveWith } from './save-with'

describe('a scene', () => {
  it('starts with Bex on the first morning, puts the job in your notebook, and never plays twice', () => {
    // 1. Set up: the first morning
    const save = saveWith()
    const scene = sceneIn(village, save, 'bedroom')!

    // 2. Do one thing: play it
    const { save: after } = playScene(village, save, scene)

    // 3. Check: it is Bex, the handle is in the notebook, and there is nothing left to play
    expect(starOf(scene)).toBe('Bex')
    expect(after.asked).toEqual(['gate-handle'])
    expect(sceneIn(village, after, 'bedroom')).toBeNull()
  })

  it('gives you a different person on the stairs for each of the eight pieces of the lens gear', () => {
    // 1. Set up: a piece in your arms, with none to seven of them in already
    const carrying = [{ part: 'lens-gear', plastic: 'Nylon' as const }]
    const trips = Array.from({ length: 8 }, (_, pieces) =>
      saveWith({ carrying, fitted: pieces === 0 ? {} : { 'lens-gear': { day: 1, plastic: 'Nylon', pieces } } }))

    // 2. Do one thing: see who has the other end each time, and with your arms empty
    const who = trips.map(whoCarries)

    // 3. Check: eight people, and nobody when there is nothing to carry
    expect(new Set(who).size).toBe(8)
    expect(who).not.toContain(null)
    expect(whoCarries(saveWith())).toBeNull()
  })
})

describe('waking up', () => {
  it('tells you how you slept, what yesterday’s repair has changed, and what is ready, in that order', () => {
    // 1. Set up: the printer’s feet went on today, and something is on the printer at 9 at night
    const evening = saveWith({
      day: 6,
      minute: 21 * 60,
      open: ['home', 'street'],
      seen: ['first-morning', ...allHeard(village)],
      fitted: { ...fitted('gate-handle'), 'printer-feet': { day: 6, plastic: 'TPU', pieces: 1 } },
      asked: ['radio-knob'],
      measured: ['radio-knob'],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'PETG', left: 30, takes: 60 } }],
    })

    // 2. Do one thing: sleep, and wake up
    const { says } = wake(village, evening, sleep(village, evening), 'slept')

    // 3. Check: the three of them
    expect(says).toEqual([...told.morning, ...told.changes['printer-feet']!, ...told.readyThisMorning(1)])
  })

  it('speaks of every repair from the day before, and leaves out how you slept to make room', () => {
    // 1. Set up: the reel handle and the lantern clips went on today, and something is ready by the morning
    const today = { day: 9, plastic: 'PETG' as const, pieces: 1 }
    const evening = saveWith({
      day: 9,
      minute: 21 * 60,
      open: everywhere,
      seen: ['first-morning', ...allHeard(village)],
      fitted: { ...fitted('gate-handle'), 'reel-handle': today, 'lantern-clips': today },
      asked: ['radio-knob'],
      measured: ['radio-knob'],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'PETG', left: 30, takes: 60 } }],
    })
    const morning = sleep(village, evening)

    // 2. Do one thing: wake up in bed, and where you nodded off
    const [bed, standing] = (['slept', 'nodded-off'] as const).map(night => wake(village, evening, morning, night).says)

    // 3. Check: both repairs and what is ready, or both repairs and why you are in bed, and never more than three boxes
    const both = [...told.changes['reel-handle']!, ...told.changes['lantern-clips']!]
    expect(bed).toEqual([...both, ...told.readyThisMorning(1)])
    expect(standing).toEqual([...told.noddedOff, ...both])
    expect([bed!.length, standing!.length]).toEqual([3, 3])
  })

  it('says it differently when you nodded off where you stood', () => {
    // 1. Set up: a quiet night, and a dry morning after it
    const evening = saveWith({ seed: 3, day: 6, minute: 21 * 60, seen: ['first-morning', ...allHeard(village)], fitted: fitted('gate-handle') })
    const morning = sleep(village, evening)

    // 2. Do one thing: wake up after each kind of night
    const [bed, standing] = (['slept', 'nodded-off'] as const).map(night => wake(village, evening, morning, night).says)

    // 3. Check: each has its own words
    expect([bed, standing]).toEqual([told.morning, told.noddedOff])
  })
})

describe('something new', () => {
  it('is explained once, and never again', () => {
    // 1. Set up: nobody has told you about the bench
    const save = saveWith()

    // 2. Do one thing: be told twice
    const once = firstTime(save, 'bench')
    const twice = firstTime(once.save, 'bench')

    // 3. Check: the words, then none, and the same save back
    expect(once.says).toEqual(told.first.bench)
    expect(twice).toEqual({ save: once.save, says: [] })
    expect(twice.save).toBe(once.save)
  })

  it('tells you to sit on the bed with the first print, because the printer is beside it', () => {
    // 1. Set up: the handle is measured
    const save = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'] })

    // 2. Do one thing: print it, and then try to print it again
    const first = printJob(village, save, 'printer-1', 'gate-handle', 'ASA')
    const again = printJob(village, first.save, 'printer-1', 'gate-handle', 'ASA')

    // 3. Check: how long it takes and the bed, and nothing at all for a printer that is busy
    expect(first.says).toEqual([...told.printStarted('Gate handle', 'ASA', 40), ...told.first.bed])
    expect(again).toEqual({ save: first.save, says: [] })
  })

  it('never says which plastic is right', () => {
    // 1. Set up: the gate is measured and the printer is free
    const save = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'] })

    // 2. Do one thing: print it in each, and take the plastic’s name out of what you are told
    const words = (['PLA', 'PETG', 'TPU', 'ASA'] as const).map(plastic =>
      printJob(village, save, 'printer-1', 'gate-handle', plastic).says.map(line => line.words.replace(plastic, '…')).join(' '))

    // 3. Check: the same words every time
    expect(new Set(words).size).toBe(1)
  })

  it('takes the ticket once, however many times the store says it is yours', () => {
    // 1. Set up: no ticket
    const save = saveWith()

    // 2. Do one thing: the store says so twice
    const once = ticketBought(save)
    const twice = ticketBought(once.save)

    // 3. Check: you have it, the tram is explained, and the second time changes nothing
    expect([once.save.hasTicket, once.says]).toEqual([true, told.first.tram])
    expect(twice.save).toBe(once.save)
  })
})
