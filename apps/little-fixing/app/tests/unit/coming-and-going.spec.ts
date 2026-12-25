import { rooms, scenes, village, whereIs } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { isInEarshot } from '@/game/noticing'
import { gameFrom, mendedBut } from './play'

const everywhere = village.areas.map(({ id }) => id)

describe('somebody you tapped', () => {
  it('goes home at their usual time, if you changed your mind on the way', { timeout: 30_000 }, () => {
    // 1. Set up: Wren in the high street in the morning, tapped, and then you steer off the other way
    const { session, pass, listen, waitUntil } = gameFrom({ day: 3, minute: 11 * 60, open: ['street'], fitted: { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } } }, { room: 'street', at: { x: 25, y: 13 }, facing: 'up' })
    listen()
    const wren = () => session.actors.find(({ who }) => who === 'Wren')
    session.tap(wren()!.at)
    pass(0.3)
    session.hold('test', 'down')
    pass(0.3)
    session.hold('test', null)
    listen()

    // 2. Do one thing: wait until the rules have Wren somewhere else
    const goes = Array.from({ length: 24 * 60 }, (_, minute) => minute).find(minute => minute > session.save.minute && whereIs(village, { ...session.save, minute }, 'Wren')?.room !== 'street')!
    waitUntil(goes + 60)

    // 3. Check: Wren has gone, and is not standing where you left them
    expect(wren()).toBeUndefined()
  })
})

describe('two people who meet head on', () => {
  it('both get to where they were going', { timeout: 60_000 }, () => {
    // 1. Set up: everything mended but the lens gear, and you at the far end of the station platform, out of the way
    const { session, pass, listen, waitUntil } = gameFrom({ day: 24, minute: 17 * 60 + 30, hasTicket: true, open: everywhere, fitted: mendedBut('lens-gear'), seen: scenes.map(({ id }) => id) }, { room: 'station', at: { x: 38, y: 6 }, facing: 'up' })
    listen()

    // 2. Do one thing: stand there while Joyce goes home and Tomasz comes over
    waitUntil(19 * 60 + 30)
    pass(1)

    // 3. Check: nobody is still on the way, and everybody is where they should be by now
    const wanted = session.actors.map(({ who }) => whereIs(village, session.save, who, 'station'))
    expect(session.actors.map(({ path }) => path.length)).toEqual(session.actors.map(() => 0))
    expect(session.actors.map(({ at }) => at)).toEqual(wanted.map(place => place?.at))
  })
})

describe('the Friday market', () => {
  it('goes up round you, and not on top of you', () => {
    // 1. Set up: a Friday, a few minutes to four, on the tile where the soup is going to be
    const soup = { x: 31, y: 21 }
    const { session, shown, listen, waitUntil } = gameFrom({ day: 19, minute: 15 * 60 + 50, hasTicket: true, open: everywhere, fitted: mendedBut('lens-gear'), seen: scenes.map(({ id }) => id) }, { room: 'harbour', at: soup, facing: 'down' })
    listen()
    const before = shown().at

    // 2. Do one thing: stand there until it opens
    waitUntil(16 * 60 + 1)

    // 3. Check: you have been moved over, to somewhere you can walk away from
    expect(before).toEqual(soup)
    expect(shown().at).not.toEqual(soup)
    session.hold('test', 'up')
    waitUntil(16 * 60 + 5)
    expect(shown().at.y).toBeLessThan(19)
  })
})

describe('a scene', () => {
  it('waits for whoever it is about to get there, and Ines gets there by train', () => {
    // 1. Set up: the last thing the station needed, in your hand, and nobody has come by train for years
    const machine = rooms.station.things.find(({ id }) => id === 'ticket-machine-gear')!.at[0]!
    const game = gameFrom({
      day: 9,
      minute: 10 * 60,
      hasTicket: true,
      open: everywhere,
      asked: ['ticket-machine-gear'],
      measured: ['ticket-machine-gear'],
      carrying: [{ part: 'ticket-machine-gear', plastic: 'Nylon' }],
      fitted: mendedBut('ticket-machine-gear', 'suitcase-wheel', 'lens-gear', 'bench-end-caps'),
    }, { room: 'station', at: { x: machine.x, y: machine.y + 1 }, facing: 'up' })
    const { session, pass, listen, shown } = game
    const ines = () => session.actors.find(({ who }) => who === 'Ines')

    // 2. Do one thing: fit it, and then stand still
    session.pressA()
    pass(1)
    listen()
    const early = shown().line
    const from = ines()!.at
    for (let turn = 0; turn < 60 && !shown().line; turn++)
      pass(0.25)

    // 3. Check: off the train, and not a word about it until Ines had stopped
    expect(early).toBeNull()
    expect(from).toEqual(rooms.station.entrances['off-the-train']!.at)
    expect(shown().line).toEqual(scenes.find(({ id }) => id === 'first-train')!.says[0])
    expect(ines()!.at).toEqual(rooms.station.spots['scene-first-train']!.at)
  })

  it.each([['the printers', { x: 29, y: 13 }], ['the floor behind it', { x: 34, y: 19 }]])('follows straight on from the belt starting, with Tomasz in sight, when you come from %s', (_, at) => {
    // 1. Set up: his roller in your hand, on your way to a belt as wide as the screen
    const { session, goTo, pass, shown } = gameFrom({
      day: 20,
      minute: 12 * 60,
      hasTicket: true,
      place: 'works-1',
      open: everywhere,
      asked: ['belt-roller'],
      measured: ['belt-roller'],
      carrying: [{ part: 'belt-roller', plastic: 'Nylon' }],
      fitted: mendedBut('belt-roller', 'lens-gear'),
      seen: scenes.map(({ id }) => id).filter(id => id !== 'tomasz-joins'),
    }, { room: 'works', at, facing: 'right' })

    // 2. Do one thing: tap the belt, and hear out what he says about it
    goTo({ x: 33, y: 15 })
    const said = shown().line
    const { at: his } = session.actors.find(({ who }) => who === 'Tomasz')!
    session.pressA()
    pass(1)

    // 3. Check: he is no lower than two rows below you, where the words are, and offers to take the parcels there and then
    expect(said).toEqual({ who: 'Tomasz', words: 'Look at it go. I’ve been late my whole life and now the parcels are early.' })
    expect(Math.abs(his.x - session.walker.at.x)).toBeLessThanOrEqual(4)
    expect(his.y - session.walker.at.y).toBeLessThanOrEqual(2)
    expect(shown().line).toEqual(scenes.find(({ id }) => id === 'tomasz-joins')!.says[0])
  })
})

describe('what somebody says to you', () => {
  it.each([
    ['works', 5, false],
    ['works', 3, true],
    ['street', 5, false],
    ['flats', 9, true],
  ] as const)('in the %s, from %i tiles away: %s', (room, away, isHeard) => {
    // 1. Set up: the two of you, that far apart
    const [them, you] = [{ x: 3, y: 9 }, { x: 3 + away, y: 9 }]

    // 2. Do one thing: ask whether it can start
    const canStart = isInEarshot(rooms[room], them, you)

    // 3. Check: only when they are on the screen with you
    expect(canStart).toBe(isHeard)
  })
})

describe('the tram', () => {
  it('is never where a stored game puts you, even one stored just as it stops', () => {
    // 1. Set up: a phone that writes down every game it is given
    const stored: string[] = []
    const { session, pass, listen } = gameFrom({ day: 9, minute: 10 * 60, hasTicket: true, open: everywhere, fitted: mendedBut('lens-gear') }, { room: 'street', ...rooms.street.entrances['off-the-tram']! }, { onKeep: ({ here }) => void stored.push(here.room) })
    listen()
    stored.length = 0

    // 2. Do one thing: ride to the harbour, asking for what is stored all the way
    session.catchTram('harbour')
    for (let frame = 0; frame < 60 * 20; frame++) {
      pass(1 / 60)
      if (session.isTalking)
        session.pressA()
      stored.push(session.kept().here.room)
    }

    // 3. Check: somewhere with a way out, every time
    expect(session.room.id).toBe('harbour')
    expect(new Set(stored)).toEqual(new Set(['harbour']))
  })

  it('forgets a press that you made as it stopped', () => {
    // 1. Set up: aboard, walking up and down with A pressed on every step
    const { session, pass, listen, shown } = gameFrom({ day: 9, minute: 10 * 60, hasTicket: true, open: everywhere, fitted: mendedBut('lens-gear') }, { room: 'street', ...rooms.street.entrances['off-the-tram']! })
    listen()
    session.catchTram('station')
    pass(1)
    for (let frame = 0; frame < 60 * 20 && shown().room === 'tram'; frame++) {
      session.hold('test', Math.floor(frame / 40) % 2 === 0 ? 'left' : 'right')
      pass(1 / 60)
      if (session.isTalking || session.walker.isMoving)
        session.pressA()
    }
    session.hold('test', null)
    pass(1)

    // 2. Do one thing: go left until you are beside the tram, and touch nothing else
    session.hold('test', 'left')
    pass(1)
    session.hold('test', null)
    pass(1)

    // 3. Check: A would get you on again, and nobody has pressed it
    expect(shown().hint).not.toBeNull()
    expect([shown().room, shown().page, shown().line]).toEqual(['station', null, null])
  })
})
