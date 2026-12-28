import type { Save, Tile } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { gameFrom, newGame, PRINTER } from './play'

const OPEN: Partial<Save> = { day: 2, open: ['home', 'street'], fitted: { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } } }
const FLOOR: Tile = { x: 7, y: 6 }

/** A morning in the post office, just inside the door, with Pat behind the counter. */
const inThePostOffice = () => gameFrom(OPEN, { room: 'post-office', at: { x: 5, y: 8 }, facing: 'up' })

describe('with "Tap the village to walk" off', () => {
  it('a tap on the floor does nothing, and a tap on Pat still walks you over to talk', () => {
    // 1. Set up: the post office, and where Pat is standing
    const { session, pass, shown } = inThePostOffice()
    const { at } = shown()
    const pat = session.actors.find(({ who }) => who === 'Pat')!

    // 2. Do one thing: tap the floor and wait, and then tap Pat and wait
    session.tap(FLOOR, false)
    pass(4)
    const after = shown().at
    session.tap(pat.at, false)
    pass(4)

    // 3. Check: you stood still, and then Pat is talking to you
    expect(after).toEqual(at)
    expect(shown().line?.who).toBe('Pat')
  })

  it('a tap on the door still takes you out of it', () => {
    // 1. Set up: up at the counter
    const { session, pass, shown } = gameFrom(OPEN, { room: 'post-office', at: { x: 5, y: 4 }, facing: 'down' })

    // 2. Do one thing: tap the door
    session.tap({ x: 5, y: 9 }, false)
    pass(4)

    // 3. Check: you are out on the high street
    expect(shown().room).toBe('street')
  })

  it('a tap anywhere still moves somebody’s words on', () => {
    // 1. Set up: Bex on her first line
    const { session, shown } = newGame()
    const { line } = shown()

    // 2. Do one thing: tap the floor
    session.tap({ x: 9, y: 8 }, false)

    // 3. Check: her second
    expect(shown().line).not.toBeNull()
    expect(shown().line).not.toBe(line)
  })

  it('a tap on the printer still walks you to it', () => {
    // 1. Set up: your room, once Bex has finished
    const { session, pass, listen, shown } = newGame()
    listen()

    // 2. Do one thing: tap the printer
    session.tap(PRINTER, false)
    pass(4)

    // 3. Check: you are standing in front of it, facing it
    expect([shown().at, shown().facing]).toEqual([{ x: PRINTER.x, y: PRINTER.y + 1 }, 'up'])
  })
})
