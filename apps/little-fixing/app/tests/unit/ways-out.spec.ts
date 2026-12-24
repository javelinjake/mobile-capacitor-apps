import { gateIsOpen } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { atTheGateWithTheHandle, HIGH_STREET, newGame } from './play'

describe('the way out of your bedroom', () => {
  it('is down the stairs and through the kitchen, with one direction held all the way', () => {
    // 1. Set up: up, dressed and talked to
    const { session, pass, listen, shown } = newGame()
    listen()
    const rooms = [shown().room]

    // 2. Do one thing: hold down for six seconds
    session.hold('pad', 'down')
    for (let frame = 0; frame < 360; frame++) {
      pass(1 / 60)
      if (rooms.at(-1) !== shown().room)
        rooms.push(shown().room)
    }

    // 3. Check: a floor down before you are outside, and the shut gate stops you
    expect(rooms).toEqual(['room', 'kitchen', 'garden'])
    expect(shown().at).toEqual({ x: 13, y: 10 })
  })

  it('takes you back up to where you left', () => {
    // 1. Set up: in the garden, just outside the front door
    const { listen, goOut, goUp, shown } = newGame()
    listen()
    goOut()
    const { room } = shown()

    // 2. Do one thing: go in and up
    goUp()

    // 3. Check: at the top of the stairs, facing into your bedroom
    expect(room).toBe('garden')
    expect([shown().room, shown().at, shown().facing]).toEqual(['room', { x: 5, y: 9 }, 'up'])
  })
})

describe('the end of the lane', () => {
  it('goes back one thing at a time: the question, then the card, then the phone', () => {
    // 1. Set up: out on the high street, being asked whether to start again
    const { session, pass, listen, goTo, shown } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    session.askAgain()
    const seen = [[shown().isOut, shown().isAskingAgain]]

    // 2. Do one thing: press Back three times
    const did = [1, 2, 3].map(() => {
      const closed = session.goBack()
      seen.push([shown().isOut, shown().isAskingAgain])
      return closed
    })

    // 3. Check: one at a time, and the third is the phone’s
    expect(seen).toEqual([[true, true], [true, false], [false, false], [false, false]])
    expect(did).toEqual([true, true, false])
  })

  it.each(['pressA', 'pressB'] as const)('closes the card with %s, but never answers the question for you with A', (press) => {
    // 1. Set up: out on the high street
    const { session, pass, listen, goTo, shown } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    session.askAgain()
    session.pressA()
    const stillAsking = shown().isOut && shown().isAskingAgain
    session.goBack()

    // 2. Do one thing: press it
    session[press]()

    // 3. Check: the question waited, and the card is gone with the gate still open
    expect(stillAsking).toBe(true)
    expect([shown().isOut, gateIsOpen(shown().save)]).toEqual([false, true])
  })

  it('lets you stay with everything you have done, or start the morning again', () => {
    // 1. Set up: out on the high street
    const { session, pass, listen, goTo, shown } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    expect(shown().isOut).toBe(true)

    // 2. Do one thing: stay, and then start again
    session.stayHere()
    const stayed = shown()
    session.startAgain()

    // 3. Check: staying kept the open gate, and starting again shut it
    expect([stayed.isOut, gateIsOpen(stayed.save)]).toEqual([false, true])
    expect([shown().room, shown().save.cash, gateIsOpen(shown().save)]).toEqual(['room', 22, false])
  })
})
