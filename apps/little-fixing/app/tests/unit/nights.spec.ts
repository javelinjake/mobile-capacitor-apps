import { BEDSIDE, gateIsOpen, lines } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { BED, bringTheHandle, DOORMAT, FRONT_DOOR, GATE, newGame, PRINTER } from './play'

const EIGHT = 20 * 60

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
    expect([before, shown().hint]).toEqual(['Sit on the bed', 'Go to sleep'])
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
    expect([shown().isSitting, shown().hint]).toEqual([false, 'Go to sleep'])
  })

  it('turns into morning in the dark, never in front of you', () => {
    // 1. Set up: beside the bed after eight
    const { session, pass, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(BED)
    listen()
    waitUntil(EIGHT + 5)
    session.pressA()

    // 2. Do one thing: go to sleep, and watch the clock and the dark together
    session.pressA()
    let darkness = 0
    while (shown().save.day === 1) {
      darkness = session.dark
      pass(1 / 60)
    }
    pass(1)

    // 3. Check: it was all but black when the day changed, and you wake beside your bed at 7am
    expect(darkness).toBeGreaterThan(0.9)
    expect([shown().save.day, shown().save.minute]).toEqual([2, 7 * 60])
    expect([shown().room, shown().at]).toEqual([BEDSIDE.room, BEDSIDE.at])
    expect(shown().line).toEqual(lines.morningAgain[0])
  })

  it('finds you at 1am, wherever you are, and takes you home', () => {
    // 1. Set up: standing in the garden at five to one in the morning
    const { pass, listen, goTo, waitUntil, shown } = newGame()
    listen()
    goTo(DOORMAT)
    waitUntil(24 * 60 + 55)
    const { room } = shown()

    // 2. Do one thing: stay up for three seconds more
    pass(3)

    // 3. Check: your own bed, 7am, and it says how you got there
    expect(room).toBe('garden')
    expect([shown().room, shown().at, shown().save.day]).toEqual(['room', BEDSIDE.at, 2])
    expect(shown().line).toEqual(lines.noddedOff[0])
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
    expect(shown().line).toEqual(lines.noddedOffSitting[0])
  })
})

describe('the wrong plastic', () => {
  it.each([
    ['sleep', EIGHT, 2, lines.morningAgain],
    ['stay up until you nod off', 24 * 60 + 59, 0, lines.noddedOffSitting],
  ])('cracks days later, Bex says so when you %s, and a tap on the open gate fits the new one', (_, until, presses, wake) => {
    // 1. Set up: a PLA handle on the gate, the dice at their lowest, and night after night until something is said
    const game = bringTheHandle(newGame({ roll: () => 0 }), 'PLA')
    const { session, pass, listen, goTo, waitUntil, shown } = game
    session.pressA()
    pass(1)
    listen()
    goTo(FRONT_DOOR)
    let heard: string[] = []
    // Twenty nights is more than any handle lasts.
    for (let night = 0; night < 20 && shown().save.asked.length === 0; night++) {
      goTo(BED)
      listen()
      waitUntil(until)
      for (let press = 0; press < presses; press++)
        session.pressA()
      pass(1.5)
      heard = listen()
    }
    const { day } = shown().save

    // 2. Do one thing: print another, carry it out, and tap the gate
    goTo(PRINTER)
    session.choosePlastic('ASA')
    listen()
    game.waitOnTheBed()
    goTo(PRINTER)
    listen()
    goTo(DOORMAT)
    goTo(GATE)
    pass(1)

    // 3. Check: day 6, in her words, and the tap was enough
    expect(day).toBe(6)
    expect(heard).toEqual([...wake, ...lines.handleCracked].map(line => line.words))
    expect([shown().save.asked, shown().save.carrying, shown().save.cracks]).toEqual([[], [], []])
    expect(gateIsOpen(shown().save)).toBe(true)
  })
})
