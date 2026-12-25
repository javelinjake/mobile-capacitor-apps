import type { Save } from '@ld/little-fixing-core'
import { partWords, rooms, scenes, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { gameFrom, mendedBut, playerOf } from './play'

const NIGHT = 22 * 60
const everywhere = village.areas.map(({ id }) => id)
const wordsOf = (id: string) => scenes.find(scene => scene.id === id)!.says.map(({ words }) => words)

/** The last evening: everything in but the lens gear, which has this many of its eight pieces. */
function lastEvening(pieces: number, more: Partial<Save> = {}): Partial<Save> {
  return {
    day: 26,
    minute: 15 * 60,
    hasTicket: true,
    place: 'works-3',
    gear: ['bike'],
    open: everywhere,
    fitted: { ...mendedBut(), 'lens-gear': { day: 26, plastic: 'Nylon', pieces } },
    ...more,
    seen: ['len-ticket', 'len-aboard', ...Array.from({ length: 8 }, (_, index) => `carry-${index + 1}`), ...(more.seen ?? [])],
  }
}
const lens = { room: 'lens-room', at: { x: 6, y: 7 }, facing: 'up' } as const
const harbour = { room: 'harbour', ...rooms.harbour.entrances['off-the-tram']! } as const

/** The last piece in, and Len and Ida heard out, so the light is on the screen. */
function watchingTheLight() {
  const game = gameFrom(lastEvening(8), lens)
  game.listen()
  return game
}

describe('the last piece', () => {
  it('has Ida say to stand back from the glass, though she came up the stairs with you', () => {
    // 1. Set up: in front of the lens with the eighth piece, and Ida behind you
    const { session, pass, listen, shown } = gameFrom(lastEvening(7, { asked: ['lens-gear'], measured: ['lens-gear'], carrying: [{ part: 'lens-gear', plastic: 'Nylon' }] }), lens)

    // 2. Do one thing: fit it, and hear what is said
    session.pressA()
    pass(1)
    const heard = listen()

    // 3. Check: Ida first, and then Len, and then the light
    expect(heard).toContain(partWords['lens-gear']!.fitted.find(({ who }) => who === 'Ida')!.words)
    expect(heard.slice(-2)).toEqual(wordsOf('the-light'))
    expect(shown().page?.kind).toBe('ending')
  })
})

describe('the light', () => {
  it('comes round again if the phone closes the app half way through it', () => {
    // 1. Set up: watching it, and the app goes
    const { session } = watchingTheLight()
    const kept = session.kept()

    // 2. Do one thing: open the app again
    const again = playerOf(createSession(kept, { village, roll: () => 0.5, onFit: () => {}, isOnTitle: true }))
    again.session.begin()
    const heard = again.listen()

    // 3. Check: the same two lines, and the light
    expect(heard).toEqual(wordsOf('the-light'))
    expect(again.shown().page?.kind).toBe('ending')
  })

  it('cannot be backed out of by mistake, with B or with Android’s Back', () => {
    // 1. Set up: watching it
    const { session, shown } = watchingTheLight()

    // 2. Do one thing: try both
    session.pressB()
    const did = session.goBack()

    // 3. Check: still there, and Back is left to the phone, which only puts the app away
    expect([shown().page?.kind, did]).toEqual(['ending', false])
  })

  it('is over once you go down, and does not start again', () => {
    // 1. Set up: watching it
    const { session, pass, shown } = watchingTheLight()

    // 2. Do one thing: go down to the tram
    session.closePage()
    pass(1)

    // 3. Check: back in the lens room with nobody talking, and somewhere to be
    expect([shown().page, shown().line, shown().room]).toEqual([null, null, 'lens-room'])
    expect(shown().goal).toBe('The last tram’s waiting')
  })
})

describe('the last tram', () => {
  it('waits for you, however long you stand and look at the light', { timeout: 30_000 }, () => {
    // 1. Set up: a few minutes to one in the morning, and it has just been round
    const { pass, shown } = gameFrom(lastEvening(8, { minute: 24 * 60 + 55, seen: ['the-light'] }), harbour)

    // 2. Do one thing: stand there for five real minutes
    pass(300)

    // 3. Check: the same night, and the tram still there
    expect([shown().save.day, shown().goal]).toEqual([26, 'The last tram’s waiting'])
  })

  it('comes round again if the phone closes the app before the last word on it', () => {
    // 1. Set up: aboard, with the first line read and the second up
    const first = gameFrom(lastEvening(8, { minute: NIGHT, seen: ['the-light'] }), harbour)
    first.session.catchTram('street')
    first.pass(2.5)
    first.session.pressA()
    const kept = first.session.kept()

    // 2. Do one thing: open the game again from what was kept, and catch it again
    const again = gameFrom(kept.save, kept.here)
    const { goal } = again.shown()
    again.session.catchTram('harbour')
    again.pass(2.5)

    // 3. Check: it was waiting, and nothing that is said on it was lost
    expect(goal).toBe('The last tram’s waiting')
    expect(again.listen()).toEqual(wordsOf('last-tram'))
    expect(again.session.kept().save.seen).toContain('last-tram')
  })

  it('is heard to the end by somebody who reads slowly, and nobody else talks over it', () => {
    // 1. Set up: at the harbour stop on the night
    const { session, pass, shown } = gameFrom(lastEvening(8, { minute: NIGHT, seen: ['the-light'] }), harbour)
    const heard: string[] = []

    // 2. Do one thing: ride it, with two and a half seconds to each box
    session.catchTram('street')
    for (let turn = 0; turn < 20 && shown().room !== 'street'; turn++) {
      pass(2.5)
      if (shown().line) {
        heard.push(shown().line!.words)
        session.pressA()
      }
    }

    // 3. Check: all three, nothing else, and the night starts to go by again once you are off
    expect(heard).toEqual(wordsOf('last-tram'))
    expect([shown().room, shown().save.minute]).toEqual(['street', NIGHT])
    pass(2)
    expect(shown().save.minute).toBeGreaterThan(NIGHT)
  })
})
