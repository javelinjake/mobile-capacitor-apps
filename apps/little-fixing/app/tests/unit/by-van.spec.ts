import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { finds, PATS_VAN, rooms, village } from '@ld/little-fixing-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { gameFrom } from './play'
import { createRobot } from './robot'
import { playToTheEnd } from './to-the-end'

const GARDEN: Kept['here'] = { room: 'garden', at: { x: 13, y: 8 }, facing: 'down' }
const PARCEL = rooms.garden.things.find(({ id }) => id === 'parcel')!.at[0]!

describe('a parcel on your step', () => {
  beforeEach(() => standInCanvas())

  it('is drawn once it has come, for as long as it is there, and a second goes on top', () => {
    // 1. Set up: nothing ordered, one for tomorrow, one this morning, one a week ago, and two
    const { save } = newGame(1)
    const parcel = (id: string, day: number) => ({ id, day, spools: { PLA: 3 as const } })
    const saves = [[], [parcel('van-1', 9)], [parcel('van-1', 8)], [parcel('van-1', 1)], [parcel('van-1', 7), parcel('van-2', 8)]].map(deliveries => ({ ...save, day: 8, deliveries }))
    const sprite = places.garden.sprites.find(({ name }) => name === 'parcel')!

    // 2. Do one thing: look at the step each time
    const looks = saves.map(now => sprite.now!({ save: now, now: 0, isCalm: false, lamps: 0, you: { x: 0, y: 0 } }))

    // 3. Check: not there, not there, one, still one, and two
    expect(looks).toEqual([null, null, '1', '1', '2'])
  })

  it('is walked over to and opened with one tap, and then it is gone and everything is on the rack', () => {
    // 1. Set up: at the front door, with a parcel along from it
    const { session, pass } = gameFrom({ day: 3, seen: [PATS_VAN], deliveries: [{ id: 'van-1', day: 3, spools: { PLA: 1, TPU: 2 } }] }, GARDEN)
    const before = session.getShown().save.spools

    // 2. Do one thing: tap it
    session.tap(PARCEL)
    pass(4)

    // 3. Check: its page is open, nine prints more of PLA and eighteen of TPU, and nothing on the step
    const { page, save } = session.getShown()
    expect(page).toMatchObject({ kind: 'parcel', parcel: { spools: { PLA: 1, TPU: 2 } } })
    expect([save.spools.PLA - before.PLA, save.spools.TPU - before.TPU, save.deliveries]).toEqual([9, 18, []])
  })
})

describe('the finishes on your shelf', () => {
  beforeEach(() => standInCanvas())
  const { save } = newGame(1)
  const rack = { silk: 3, wood: 0, glow: 1, beach: 0 }
  const lookOf = (room: keyof typeof places, name: string, now: Save) => places[room].sprites.find(sprite => sprite.name === name)!.now!({ save: now, now: 0, isCalm: false, lamps: 1, you: { x: 0, y: 0 } })

  it('stand wherever your printers are now, and only the ones with something left on them', () => {
    // 1. Set up: some silk and some glow, with your printers in each of the four places in turn
    const homes = [['box-room', 'bedroom'], ['garage', 'garage'], ['shop', 'shop'], ['works-1', 'works']] as const

    // 2. Do one thing: look at all four shelves each time
    const seen = homes.map(([place]) => homes.map(([, room]) => lookOf(room, 'finishes', { ...save, place, finishes: rack })))

    // 3. Check: on the one shelf, and no wood or beach
    expect(seen).toEqual(homes.map(([place]) => homes.map(([other]) => other === place ? 'silk/glow' : null)))
  })

  it('is where a thing made in one looks like what it is made of', () => {
    // 1. Set up: a plain box of dragon eggs on the shelf, and one in silk
    const shelf = [{ part: 'dragon-eggs', plastic: 'PLA' as const }, { part: 'dragon-eggs', plastic: 'PLA' as const, finish: 'silk' as const }]

    // 2. Do one thing: look at the shelf
    const seen = lookOf('bedroom', 'shelf', { ...save, shelf })

    // 3. Check: one of each
    expect(seen).toBe('dragon-eggs/dragon-eggs in silk')
  })

  it('light up at night when one of them is glow, and not when it has gone', () => {
    // 1. Set up: silk and glow, and then silk alone
    const saves = [rack, { ...rack, glow: 0 }].map(finishes => ({ ...save, finishes }))

    // 2. Do one thing: look for the light
    const lights = saves.map(now => lookOf('bedroom', 'finishes-glow', now))

    // 3. Check: only the first
    expect(lights).toEqual(['silk/glow', null])
  })
})

describe('the whole game, by van and by the beach', () => {
  it('can be finished by somebody who sends for their filament and waits for the morning, goes along the beach every other one, sorts at Dov’s and winds their own', { timeout: 180_000 }, () => {
    // 1. Set up: the first morning, and somebody who would sooner fill in a slip than walk to a counter, and likes a walk before they start
    const session = createSession(newGame(6), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back, and then that day out: a parcel that came with the light has waited for it
    const { save, mended, leastCash, parcels, visited, lately } = playToTheEnd(session, { ordersByVan: true, goesToTheBeach: true })
    const robot = createRobot(session, { ordersByVan: true, goesToTheBeach: true })
    for (let turn = 0; turn < 300 && robot.save().day === save.day; turn++)
      robot.doSomething()

    // 3. Check: all 60, never in debt, a good few parcels, every one of them opened, and no later in the year than for anybody else
    expect(mended, lately).toBe(60)
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(parcels).toBeGreaterThanOrEqual(5)
    expect(robot.save().day).toBe(save.day + 1)
    expect(robot.save().deliveries.filter(({ day }) => day <= save.day)).toEqual([])
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
    // Filament they wound themselves, nothing left to sort, and finds in the tray that are all different
    expect(visited.has('tideline')).toBe(true)
    expect(save.finishes.beach).toBeGreaterThanOrEqual(6)
    expect(save.beach.lumpy).toBeUndefined()
    const found = finds.filter(({ id }) => save.finds[id])
    expect(found.length).toBeGreaterThanOrEqual(8)
    expect(Object.values(save.finds).every(count => count === 1)).toBe(true)
  })
})
