import type { RoomId } from '../src/places/types'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { press } from '../src/play/press'
import { isDone } from '../src/rules/items'
import { asksToday, canGo, fit, giveTicket } from '../src/rules/jobs'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

const areas = village.areas.map(({ id }) => id)
const street = ['gate-handle', 'radio-knob', 'letterbox-flap']
/** Day nine, with the lever for Len's tram in your hands. */
const holdingLever = saveWith({
  day: 9,
  open: ['home', 'street'],
  fitted: fitted(...street),
  asked: ['tram-lever'],
  carrying: [{ part: 'tram-lever', plastic: 'PETG' }],
})

describe('the ticket', () => {
  it('is what opens the harbour, though the lever is mended and paid for without it', () => {
    // 1. Set up: the lever fitted, and no ticket
    const without = fit(village, holdingLever, 'tram-lever', 0)

    // 2. Do one thing: buy the ticket
    const withTicket = giveTicket(without)

    // 3. Check: the lever counted and paid £40 already, and the harbour opens the moment you have the ticket
    expect([isDone(village, without, 'tram-lever'), without.cash]).toEqual([true, 62])
    expect([canGo(without, 'harbour'), canGo(withTicket, 'harbour')]).toEqual([false, true])
  })

  it('is what lets anybody past the high street ask for things', () => {
    // 1. Set up: the lever fitted, without the ticket and with it
    const without = fit(village, holdingLever, 'tram-lever', 0)

    // 2. Do one thing: see who at the harbour needs something
    const asking = [without, giveTicket(without)].map(save => asksToday(village, save).filter(({ area }) => area === 'harbour').map(({ who }) => who))

    // 3. Check: nobody, then all four of them who can
    expect(asking).toEqual([[], ['Mags', 'Noor', 'Dov', 'Kit']])
  })

  it('opens the allotments too when the vent clips are already in', () => {
    // 1. Set up: Pat's greenhouse and the tram are both mended, and there is no ticket
    const save = saveWith({ open: ['home', 'street', 'harbour', 'allotments'] })

    // 2. Do one thing: buy it
    const after = giveTicket(save)

    // 3. Check: neither was open before, and both are now
    expect(areas.filter(area => canGo(save, area))).toEqual(['home', 'street'])
    expect(areas.filter(area => canGo(after, area))).toEqual(['home', 'street', 'harbour', 'allotments'])
  })

  it('is not offered at the allotments gate until the tram has its lever', () => {
    // 1. Set up: the greenhouse mended and the gate unlocked, before the lever is on, after it, and with a ticket already
    const before = saveWith({ open: ['home', 'street', 'allotments'], fitted: fitted(...street, 'vent-clips') })
    const after = fit(village, { ...before, asked: ['tram-lever'], carrying: holdingLever.carrying }, 'tram-lever', 0)
    const saves = [before, after, giveTicket(before)]
    const pressGate = (save: Save, room: RoomId) => press(village, save, { door: rooms[room].doors.find(({ to }) => to.room === 'allotments')! }, 0)

    // 2. Do one thing: press A at the gate, on the high street and at the end of the garden
    const [onTheStreet, atTheBack] = (['street', 'garden'] as const).map(room => saves.map(save => pressGate(save, room)))

    // 3. Check: a line about the tram, then the ticket, then straight through, the same at both
    expect(onTheStreet!.map(({ then }) => then)).toEqual([undefined, { kind: 'ticket' }, undefined])
    expect(onTheStreet!.map(({ says }) => says.map(({ words }) => words))).toEqual([[expect.stringContaining('Len’s tram')], [], []])
    expect(atTheBack!.map(({ says, then }) => ({ says, then }))).toEqual(onTheStreet!.map(({ says, then }) => ({ says, then })))
  })

  it('does not mend anything by itself', () => {
    // 1. Set up: the first morning
    const save = saveWith()

    // 2. Do one thing: buy the ticket straight away
    const after = giveTicket(save)

    // 3. Check: the gate is still shut
    expect(areas.filter(area => canGo(after, area))).toEqual(['home'])
  })

  it('changes nothing the second time', () => {
    // 1. Set up: somebody who has one, and presses restore
    const save = giveTicket(saveWith())

    // 2. Do one thing: give them another
    const after = giveTicket(save)

    // 3. Check: the very same save
    expect(after).toBe(save)
  })
})
