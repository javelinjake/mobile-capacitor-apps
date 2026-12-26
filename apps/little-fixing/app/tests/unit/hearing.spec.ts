import type { Speakers } from '@/game/hearing'
import type { Shown } from '@/game/shown'
import { rooms } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { hear, humAt } from '@/game/hearing'
import { newGame } from '@/game/store'
import { newGame as play } from './play'

const { save } = newGame(1)
const printing = (left: number) => ({ ...save, printers: [{ id: 'printer-1', kind: 'small' as const, job: { part: 'gate-handle', plastic: 'ASA' as const, left, takes: 40 } }] })

/** A game that says only what a test tells it to, and speakers that write down what they were asked for. */
function listening(from: Partial<Shown> = {}) {
  const heard: string[] = []
  const speakers: Speakers = {
    setPlace: room => void heard.push(`in ${room}`),
    setHum: () => {},
    play: name => void heard.push(name),
    speak: (who, words) => void heard.push(`${who}: ${words}`),
    playEnding: () => void heard.push('the ending'),
  }
  let shown = { save, room: 'bedroom', at: { x: 5, y: 5 }, facing: 'down', line: null, page: null, ...from } as Shown
  let tell = () => {}
  hear({
    getShown: () => shown,
    subscribe: (listener) => {
      tell = listener
      return () => {}
    },
  }, speakers)
  heard.length = 0
  const then = (change: Partial<Shown>) => {
    heard.length = 0
    shown = { ...shown, ...change }
    tell()
    return [...heard]
  }
  return { then }
}

describe('what you hear', () => {
  it('is one step for every tile, by what is under your feet', () => {
    // 1. Set up: your room, and then the garden
    const upstairs = listening()
    const outside = listening({ room: 'garden', at: { x: 5, y: 13 } })

    // 2. Do one thing: take a step in each, and stand still in the second
    const steps = [upstairs.then({ at: { x: 6, y: 5 } }), outside.then({ at: { x: 6, y: 13 } }), outside.then({ hint: 'Talk to Bex' })]

    // 3. Check: floorboards, the path, and nothing
    expect(steps).toEqual([['step-indoors'], ['step-path'], []])
  })

  it('is a door between indoors and out, a bell for the tram, and nothing along a lane', () => {
    // 1. Set up: three places to leave
    const leave = (from: Shown['room'], to: Shown['room']) => listening({ room: from }).then({ room: to })

    // 2. Do one thing: go through each
    const heard = [leave('kitchen', 'garden'), leave('street', 'tram'), leave('garden', 'street')]

    // 3. Check: and the place you are in changes each time
    expect(heard).toEqual([['in garden', 'door'], ['in tram', 'tram-bell'], ['in street']])
  })

  it('is a horn for the railcar, getting on and getting off', () => {
    // 1. Set up: Arthur’s yard, and the seat by the window
    const [yard, seat] = [listening({ room: 'station' }), listening({ room: 'railcar' })]

    // 2. Do one thing: get on, and get off at the other end, at ten past
    const heard = [yard.then({ room: 'railcar' }), seat.then({ room: 'much-rattling', save: { ...save, minute: 610 } })]

    // 3. Check: once each
    expect(heard).toEqual([['in railcar', 'horn'], ['in much-rattling', 'horn']])
  })

  it('is a train on the hour in Much Rattling, and everything that is loose, until the pads are in', () => {
    // 1. Set up: just before eleven in the tea room, with the pads out and with them in, and in the garden at home
    const early = { ...save, minute: 659 }
    const mended = { ...early, fitted: { 'viaduct-pads': { day: 1, plastic: 'TPU' as const, pieces: 1 } } }
    const [loose, quiet, home] = [listening({ room: 'tea-room', save: early }), listening({ room: 'tea-room', save: mended }), listening({ room: 'garden', save: early })]

    // 2. Do one thing: let the hour come, and in the first of them walk out into the lane under it
    const heard = [loose.then({ save: { ...early, minute: 660 } }), loose.then({ room: 'much-rattling' }), quiet.then({ save: { ...mended, minute: 660 } }), home.then({ save: { ...early, minute: 660 } })]

    // 3. Check: once, with the rattling only while there is something loose, and nothing at all at home
    expect(heard).toEqual([['train', 'rattle'], ['in much-rattling', 'door'], ['train'], []])
  })

  it('is the clock striking under the train, from when Cyril has heard it, and never while anything rattles', () => {
    // 1. Set up: just before eleven in the lane with the pads in, before the last scene and after it, and after it with the pads split
    const mended = { ...save, minute: 659, fitted: { 'viaduct-pads': { day: 1, plastic: 'TPU' as const, pieces: 1 } } }
    const heardIt = { ...mended, seen: ['much-rattling-mended'] }
    const split = { ...heardIt, asked: ['viaduct-pads'], fitted: { 'viaduct-pads': { day: 1, plastic: 'PLA' as const, pieces: 1 } } }

    // 2. Do one thing: let the hour come in each
    const heard = [mended, heardIt, split].map(from => listening({ room: 'much-rattling', save: from }).then({ save: { ...from, minute: 660 } }))

    // 3. Check: only the second time
    expect(heard).toEqual([['train'], ['train', 'bong'], ['train', 'rattle']])
  })

  it('leaves the last train to the last scene', () => {
    // 1. Set up: the lane, just before four
    const early = { ...save, minute: 959 }
    const { then } = listening({ room: 'much-rattling', save: early })

    // 2. Do one thing: come to the hour with the scene over the top
    const heard = then({ save: { ...early, minute: 960 }, page: { kind: 'finale', village: 'much-rattling' } })

    // 3. Check: not a sound, until the scene is ready for it
    expect(heard).toEqual([])
  })

  it('is a voice for somebody, and nothing when the game itself is telling you', () => {
    // 1. Set up: quiet
    const { then } = listening()

    // 2. Do one thing: Bex speaks, and then the game does
    const heard = [then({ line: { who: 'Bex', words: 'Morning!' } }), then({ line: { who: null, words: 'Your hands are full.' } })]

    // 3. Check
    expect(heard).toEqual([['Bex: Morning!'], []])
  })

  it('is a beep when a print for somebody comes off, wherever you are, and a coin when you are paid', () => {
    // 1. Set up: a minute left on the gate handle, and you in the garden
    const { then } = listening({ room: 'garden', save: printing(1) })

    // 2. Do one thing: it finishes, and then somebody pays you
    const finished = then({ save })
    const paid = then({ save: { ...save, cash: save.cash + 20 } })

    // 3. Check
    expect([finished, paid]).toEqual([['beep'], ['coin']])
  })

  it('is the whole tune at the end, and the broken organ when you lean in to measure it', () => {
    // 1. Set up: quiet
    const { then } = listening()

    // 2. Do one thing: open each page
    const heard = [then({ page: { kind: 'measure', part: 'fair-organ-keys' } }), then({ page: { kind: 'ending' } })]

    // 3. Check
    expect(heard).toEqual([['organ-broken'], ['the ending']])
  })
})

describe('the printer', () => {
  it('hums louder the nearer you are, climbs a note at the end, and is silent when idle', () => {
    // 1. Set up: a print with half an hour to go, and one with five minutes
    const { bedroom } = rooms
    const [at] = bedroom.things.find(({ id }) => id === 'printer-0')!.at

    // 2. Do one thing: listen from beside it, from across the room, near the end, and to nothing
    const beside = humAt(bedroom, printing(30), { x: at!.x, y: at!.y + 1 })
    const across = humAt(bedroom, printing(30), { x: at!.x - 6, y: at!.y + 1 })
    const ending = humAt(bedroom, printing(5), { x: at!.x, y: at!.y + 1 })
    const idle = humAt(bedroom, save, { x: at!.x, y: at!.y + 1 })

    // 3. Check
    expect(beside.level).toBeGreaterThan(across.level)
    expect([beside.isNearlyDone, ending.isNearlyDone]).toEqual([false, true])
    expect(idle).toEqual({ level: 0, isNearlyDone: false })
  })
})

describe('the tram', () => {
  it('keeps its driver and everybody on board until it stops', () => {
    // 1. Set up: on the tram
    const { session, pass } = play()
    session.catchTram('harbour')
    pass(1)
    const aboard = session.actors.map(({ who }) => who)

    // 2. Do one thing: ride for another three seconds
    pass(3)

    // 3. Check: the same people, where they were
    expect(aboard).toContain('Len')
    expect(session.actors.map(({ who }) => who)).toEqual(aboard)
  })
})
