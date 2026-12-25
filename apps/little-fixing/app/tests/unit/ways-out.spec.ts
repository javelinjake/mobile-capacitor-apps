import { describe, expect, it } from 'vitest'
import { newGame } from './play'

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
    expect(rooms).toEqual(['bedroom', 'kitchen', 'garden'])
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
    expect([shown().room, shown().at, shown().facing]).toEqual(['bedroom', { x: 5, y: 9 }, 'up'])
  })
})
