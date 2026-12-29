import { describe, expect, it } from 'vitest'
import { gameFrom } from './play'

/** The second day, with the gate mended and nothing else, so Pat is only minding the post. */
const inThePost = (minute = 600) => gameFrom({ day: 2, minute, cash: 40, open: ['home', 'street'], fitted: { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } } }, { room: 'post-office', at: { x: 5, y: 8 }, facing: 'up' })

describe('at the post office', () => {
  it('a tap on Pat is a word with Pat, from in front of the counter', () => {
    // 1. Set up: just inside the door
    const { session, pass } = inThePost()
    const pat = session.actors.find(({ who }) => who === 'Pat')!

    // 2. Do one thing: tap Pat, and walk there
    session.tap(pat.at)
    pass(4)

    // 3. Check: Pat is talking, and you never went round the back
    const { line, page, at } = session.getShown()
    expect(line?.who).toBe('Pat')
    expect(page).toBeNull()
    expect(at.y).toBe(4)
  })

  it('a at the counter asks which you came for, wherever along it you and Pat are', () => {
    // 1. Set up: at the left end of the counter, with Pat in the middle
    const { session, pass } = inThePost()
    session.tap({ x: 3, y: 4 })
    pass(3)
    session.hold('keys', 'up')
    pass(0.2)
    session.hold('keys', null)
    const { hint } = session.getShown()

    // 2. Do one thing: press A
    session.pressA()

    // 3. Check: the button said so, and the choice is up
    expect(hint).toBe('Talk to Pat, or buy')
    expect(session.getShown().page).toEqual({ kind: 'served', seller: 'Pat' })
  })

  it('pat does not stand still all day, and never leaves the counter to do it', () => {
    // 1. Set up: just inside the door, first thing
    const { session, pass } = inThePost(540)
    const seen = new Set<string>()

    // 2. Do one thing: watch for a minute, which is two hours there
    for (let second = 0; second < 60; second++) {
      pass(1)
      const pat = session.actors.find(({ who }) => who === 'Pat')
      seen.add(pat ? `${pat.at.y}` : 'gone')
      seen.add(`at ${pat?.at.x}`)
    }

    // 3. Check: always in the row behind the counter, and at the pile, the middle and the pigeonholes at one time or another
    expect([...seen].filter(place => !place.startsWith('at'))).toEqual(['1'])
    expect([...seen]).toEqual(expect.arrayContaining(['at 3', 'at 5', 'at 7']))
  })
})
