import type { Save } from '@ld/little-fixing-core'
import type { Speakers } from '@/game/hearing'
import type { Shown } from '@/game/shown'
import { find, lookOf, rooms, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { hear, humAt } from '@/game/hearing'
import { newGame } from '@/game/store'
import { newGame as play } from './play'

const { save } = newGame(1)
const printing = (left: number) => ({ ...save, printers: [{ id: 'printer-1', kind: 'small' as const, job: { part: 'gate-handle', plastic: 'ASA' as const, left, takes: 40 } }] })

/** A game that says only what a test tells it to, and speakers that write down what they were asked for. */
function listening(from: Partial<Shown> = {}, isCalm?: () => boolean) {
  const heard: string[] = []
  const speakers: Speakers = {
    setPlace: (room, _, sky) => void heard.push(sky && sky.month !== 'May' ? `in ${room} in ${sky.month}` : `in ${room}`),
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
  }, speakers, isCalm)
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

  it('is another sky over the same room when you wake up in the next month', () => {
    // 1. Set up: your bedroom on the last night of May
    const upstairs = listening({ save: { ...save, day: 7 } })

    // 2. Do one thing: sleep
    const heard = upstairs.then({ save: { ...save, day: 8 } })

    // 3. Check: the same room, told it is June
    expect(heard).toEqual(['in bedroom in June'])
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
    expect(heard).toEqual([['train', 'cups'], ['in much-rattling', 'door'], ['train'], []])
  })

  it('is the clock striking under the train, from when Cyril has heard it, and never while anything rattles', () => {
    // 1. Set up: just before eleven in the lane with the pads in, before the last scene and after it, and after it with the pads split
    const mended = { ...save, minute: 659, fitted: { 'viaduct-pads': { day: 1, plastic: 'TPU' as const, pieces: 1 } } }
    const heardIt = { ...mended, seen: ['much-rattling-mended'] }
    const split = { ...heardIt, asked: ['viaduct-pads'], fitted: { 'viaduct-pads': { day: 1, plastic: 'PLA' as const, pieces: 1 } } }

    // 2. Do one thing: let the hour come in each
    const heard = [mended, heardIt, split].map(from => listening({ room: 'much-rattling', save: from }).then({ save: { ...from, minute: 660 } }))

    // 3. Check: only the second time
    expect(heard).toEqual([['train'], ['train', 'bong'], ['train', 'cups']])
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

  it('is the noise of what is wrong, as it goes in and whenever you look at it', () => {
    // 1. Set up: a catch on Pat’s hatch that has come out each way it can
    const looking = (came: Partial<Save['fitted'][string]>, cracks: Save['cracks'] = []) => {
      const after: Save = { ...save, day: 5, cracks, fitted: { 'hatch-catch': { day: 1, plastic: 'PETG', pieces: 1, ...came } } }
      return listening({ save: after }).then({ line: { who: null, words: lookOf(village, after, 'hatch-catch')! } })
    }

    // 2. Do one thing: look at each
    const heard = [looking({ mistake: 'too-tight' }), looking({ mistake: 'too-loose' }), looking({ mistake: 'snapped' }), looking({ mistake: 'sticks-out' }), looking({ mistake: 'backwards' }), looking({}, [{ part: 'hatch-catch', day: 40, since: 1 }])]

    // 3. Check: a noise of its own for each
    expect(heard).toEqual([['squeak'], ['rattle'], ['twang'], ['catch'], ['wrong-way'], ['droop']])
  })

  it('is a little bell for a neat job, and nothing extra for a quick one or one that is only fine', () => {
    // 1. Set up: nothing mended yet
    const mending = (part: string, came: Partial<Save['fitted'][string]>) =>
      listening().then({ save: { ...save, fitted: { [part]: { day: 1, plastic: find(village, part).plastic, pieces: 1, ...came } } } })

    // 2. Do one thing: mend a neat catch, a catch that is fine, and the gate handle, which asks for nothing but the plastic
    const heard = [mending('hatch-catch', { isNeat: true }), mending('hatch-catch', {}), mending('gate-handle', {})]

    // 3. Check: one bell
    expect(heard).toEqual([['brass'], [], []])
  })

  it('is the brass band for a new plastic out of the book, a page for opening it, and everybody cheering when Pat does', () => {
    // 1. Set up: an ordinary morning, and one with Pat just finishing what there is to say at your gate
    const quiet = listening()
    const atTheGate = listening({ line: { who: 'Pat', words: 'So far.' } as unknown as Shown['line'] })

    // 2. Do one thing: earn one, remember something else, open the book yourself, and have it opened by Pat
    const earned = quiet.then({ save: { ...save, seen: [...save.seen, 'shell-wood'] } })
    const remembered = quiet.then({ save: { ...save, seen: [...save.seen, 'shell-wood', 'len-ticket'] } })
    const byYou = quiet.then({ page: { kind: 'book' } })
    const byPat = atTheGate.then({ line: null, page: { kind: 'book' } })

    // 3. Check: a different noise for each, and none for anything else you remember
    expect([earned, remembered, byYou, byPat]).toEqual([['brass'], [], ['page'], ['cheer']])
  })

  it('is the whole print over again when you pick it up, unless things should keep still', () => {
    // 1. Set up: a catch waiting on the shelf, on two phones
    const waiting: Save = { ...save, shelf: [{ part: 'hatch-catch', plastic: 'ASA' }] }
    const taken: Save = { ...waiting, shelf: [], carrying: waiting.shelf }

    // 2. Do one thing: pick it up on each
    const heard = [false, true].map(isCalm => listening({ save: waiting }, () => isCalm).then({ save: taken }))

    // 3. Check: the sound goes with the picture
    expect(heard).toEqual([['whole-print'], []])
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

describe('the van', () => {
  const parcel = { id: 'van-1', day: 2, spools: { PLA: 3 as const } }

  it('is heard once, on the morning it has been', () => {
    // 1. Set up: a parcel ordered for the second day
    const { then } = listening({ save: { ...save, deliveries: [parcel] } })

    // 2. Do one thing: wake up on that day, and then let the clock run on
    const heard = [420, 421].map(minute => then({ save: { ...save, day: 2, minute, deliveries: [parcel] } }))

    // 3. Check: the room under the new day’s sky, the van, and then nothing more
    expect(heard).toEqual([['in bedroom', 'van'], []])
  })

  it('leaves a parcel you can hear being opened', () => {
    // 1. Set up: out in the garden
    const { then } = listening({ room: 'garden' })

    // 2. Do one thing: open it
    const heard = then({ page: { kind: 'parcel', parcel } })

    // 3. Check: the tape
    expect(heard).toEqual(['parcel'])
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
