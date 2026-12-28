import { rooms, ticketBought, told } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { BED, bringTheHandle, GATE, newGame, PRINTER } from './play'

const EIGHT = 20 * 60
const BEDSIDE = rooms.bedroom.entrances.bedside!

describe('bedtime', () => {
  it('changes the button by itself at 8pm, while you stand beside the bed', () => {
    // 1. Set up: beside the bed at one minute to eight, and nobody moves
    const { session, pass, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(BED)
    listen()
    session.pressA()
    waitUntil(EIGHT - 1)
    const before = shown().hint

    // 2. Do one thing: let one more minute go by
    pass(0.6)

    // 3. Check: a seat, and then a bed
    expect([before, shown().hint]).toEqual(['Sit on the bed', 'Go to bed'])
  })

  it('and while you sit on it', () => {
    // 1. Set up: you sit down in the morning, and stay there past eight
    const { session, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(BED)
    listen()
    waitUntil(EIGHT + 5)
    const sitting = shown().hint

    // 2. Do one thing: stand up
    session.pressA()

    // 3. Check: A stood you up, and would now put you to bed
    expect(sitting).toBe('Stand up')
    expect([shown().isSitting, shown().hint]).toEqual([false, 'Go to bed'])
  })

  it('turns into morning in the dark, never in front of you', () => {
    // 1. Set up: beside the bed after eight
    const { session, pass, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(BED)
    listen()
    waitUntil(EIGHT + 5)
    session.pressA()

    // 2. Do one thing: go to bed, and watch the clock and the dark together
    session.pressA()
    session.goToBed()
    let darkness = 0
    while (shown().save.day === 1) {
      darkness = session.dark
      pass(1 / 60)
    }
    pass(1)

    // 3. Check: it was all but black when the day changed, and you wake beside your bed at 7am
    expect(darkness).toBeGreaterThan(0.9)
    expect([shown().save.day, shown().save.minute]).toEqual([2, 7 * 60])
    expect([shown().room, shown().at]).toEqual(['bedroom', BEDSIDE.at])
    expect(shown().line).toEqual(told.morning[0])
  })

  it('finds you at 1am, wherever you are, and takes you home', () => {
    // 1. Set up: standing in the garden at five to one in the morning
    const { pass, listen, goOut, waitUntil, shown } = newGame()
    listen()
    goOut()
    waitUntil(24 * 60 + 55)
    const { room } = shown()

    // 2. Do one thing: stay up for three seconds more
    pass(3)

    // 3. Check: your own bed, 7am, and it says how you got there
    expect(room).toBe('garden')
    expect([shown().room, shown().at, shown().save.day]).toEqual(['bedroom', BEDSIDE.at, 2])
    expect(shown().line).toEqual(told.noddedOff[0])
  })
})

describe('a ticket that comes as you fall asleep', () => {
  it('is still yours in the morning', () => {
    // 1. Set up: into bed, with the store still thinking about it
    const { session, pass, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(BED)
    listen()
    waitUntil(EIGHT + 5)
    session.pressA()
    session.pressA()
    session.goToBed()
    pass(1 / 60)

    // 2. Do one thing: the store says yes before it is quite dark
    session.act(ticketBought, true)
    pass(1)

    // 3. Check: the next day, with your ticket
    expect([shown().save.day, shown().save.hasTicket]).toEqual([2, true])
  })
})

describe('nodding off on the bed', () => {
  it('only ever gets darker until it is morning', () => {
    // 1. Set up: sitting on the bed at a few minutes to one, with your eyes shut
    const { session, pass, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(BED)
    listen()
    waitUntil(24 * 60 + 58)
    const darkness = [session.dark]

    // 2. Do one thing: stay there until the day changes
    for (let frame = 0; frame < 120 && shown().save.day === 1; frame++) {
      pass(1 / 60)
      darkness.push(session.dark)
    }
    darkness.pop()

    // 3. Check: no flash of light on the way, and it knows you were sitting
    expect(shown().save.day).toBe(2)
    expect(darkness.every((dark, index) => index === 0 || dark >= darkness[index - 1]!)).toBe(true)
    expect(shown().line).toEqual(told.noddedOffSitting[0])
  })
})

describe('the wrong plastic', () => {
  it.each([
    ['go to bed', EIGHT, true, told.morning],
    ['stay up until you nod off', 24 * 60 + 59, false, told.noddedOffSitting],
  ])('cracks days later, you wake up to hear of it when you %s, and a tap on the open gate fits the new one', { timeout: 30_000 }, (_, until, isBed, how) => {
    // 1. Set up: a PLA handle on the gate, the dice at their lowest, and night after night until something is said
    const game = bringTheHandle(newGame({ roll: () => 0 }), 'PLA')
    const { session, pass, listen, goTo, goOut, goUp, waitUntil, print, shown } = game
    session.pressA()
    pass(1)
    listen()
    goUp()
    let heard: string[] = []
    // Twenty nights is more than any handle lasts.
    for (let night = 0; night < 20 && shown().save.asked.length === 0; night++) {
      goTo(BED)
      listen()
      waitUntil(until)
      if (isBed) {
        session.pressA()
        session.goToBed()
      }
      pass(1.5)
      heard = listen()
    }
    const { day } = shown().save

    // 2. Do one thing: print another, carry it out, and tap the gate
    goTo(PRINTER)
    print('ASA')
    listen()
    game.waitOnTheBed()
    goTo(PRINTER)
    listen()
    goOut()
    goTo(GATE)
    pass(1)

    // 3. Check: day 3, two days after it went on, told kindly, and the tap was enough
    expect(day).toBe(3)
    expect(heard).toEqual([...how, ...told.gaveWay(['Gate handle'], true)].map(line => line.words))
    expect([shown().save.asked, shown().save.carrying, shown().save.cracks]).toEqual([[], [], []])
    expect(shown().save.fitted['gate-handle']).toMatchObject({ plastic: 'ASA' })
  })
})
