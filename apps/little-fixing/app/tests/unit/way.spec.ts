import type { Save, Tile } from '@ld/little-fixing-core'
import { findQuest, partWords, questAnswered, rooms, told, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { atTheGateWithTheHandle, gameFrom, newGame } from './play'
import { readyFor } from './side-quests'

const HANDLE: Save['fitted'] = { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } }
const IN_THE_STREET = { room: 'street', at: { x: 20, y: 13 }, facing: 'down' } as const
/** Out of the gate and on the high street, with two things in the notebook. */
const outOfTheGate = (isLed = () => false) => gameFrom({ day: 2, open: ['home', 'street'], fitted: HANDLE, asked: ['letterbox-flap', 'radio-knob'] }, IN_THE_STREET, { isLed })
/** The tile something in this room is on. */
const tileOf = (room: keyof typeof rooms, part: string): Tile => rooms[room].things.find(({ use }) => use.kind === 'part' && use.part === part)!.at[0]!

describe('the footprints on the floor', () => {
  it('are there on the first morning, and gone once the gate is open', () => {
    // 1. Set up: Bex has just asked, and then a game where you are at the gate with the handle
    const first = newGame()
    first.listen()
    const before = first.session.footprints.length
    const { session, listen, pass } = atTheGateWithTheHandle()

    // 2. Do one thing: fit it, and hear everybody out
    session.pressA()
    pass(1)
    const heard = listen()

    // 3. Check: there were some, there are none, and somebody said how to get them back
    expect(before).toBeGreaterThan(0)
    expect(session.footprints).toEqual([])
    expect(heard.at(-1)).toBe(told.first.wander[0]!.words)
  })

  it('come when you tap Show me, and go when you let go of it', () => {
    // 1. Set up: on the high street, with none
    const { session, shown } = outOfTheGate()
    const before = [session.footprints.length, shown().goal]

    // 2. Do one thing: ask to be shown the letterbox, and then stop
    session.follow('letterbox-flap')
    const during = [session.footprints.length > 0, shown().goal]
    session.follow(null)

    // 3. Check: none and a count, then some and where to, then as it was
    expect(during).toEqual([true, 'Measure the letterbox, on the post office door'])
    expect([session.footprints.length, shown().goal]).toEqual(before)
    expect(before).toEqual([0, expect.stringMatching(/^2 things to mend/)])
  })

  it('stop when the side quest they lead to is over', () => {
    // 1. Set up: following the visitors’ book, with only the answer to give
    const book = findQuest(village, 'guest-book')!
    const { session, shown } = gameFrom(readyFor(book, 3), IN_THE_STREET)
    session.follow('guest-book')
    const before = [session.footprints.length > 0, shown().following]

    // 2. Do one thing: give it
    session.act(save => questAnswered(village, save, 'guest-book', 'blank'))

    // 3. Check: there were some, and now nothing is being followed
    expect(before).toEqual([true, 'guest-book'])
    expect([session.footprints, shown().following]).toEqual([[], null])
  })

  it('are there all the time for somebody who switches that on, from the next step they take', () => {
    // 1. Set up: on the high street with it off
    let isLed = false
    const { session, goTo } = outOfTheGate(() => isLed)
    const off = session.footprints.length

    // 2. Do one thing: switch it on, and walk on a little
    isLed = true
    goTo({ x: 22, y: 13 })

    // 3. Check: none, and then some
    expect(off).toBe(0)
    expect(session.footprints.length).toBeGreaterThan(0)
  })
})

describe('something broken that nobody has mentioned', () => {
  it('goes in the notebook when you walk up to it and press A', () => {
    // 1. Set up: upstairs on the second morning, with nothing in the notebook
    const { goTo, listen, shown } = gameFrom({ day: 2, open: ['home', 'street'], fitted: HANDLE }, { room: 'bedroom', at: { x: 4, y: 5 }, facing: 'down' })

    // 2. Do one thing: tap the cupboard with its shelf at the bottom
    goTo(tileOf('bedroom', 'shelf-pegs'))
    const heard = listen()

    // 3. Check: you looked, it is written down, and the line at the bottom counts it
    expect(heard).toEqual([partWords['shelf-pegs']!.broken, told.first.find[0]!.words])
    expect(shown().save.asked).toEqual(['shelf-pegs'])
    expect(shown().goal).toMatch(/^1 thing to mend/)
  })
})
