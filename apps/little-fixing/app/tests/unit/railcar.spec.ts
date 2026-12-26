import type { RoomId } from '@ld/little-fixing-core'
import { rooms, scenes, told, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { RIDE_SECONDS } from '@/game/ride'
import { createGameStore } from '@/game/store'
import { LANE, railcarSave, STATION } from './down-the-line'
import { gameFrom } from './play'

const ARRIVED = RIDE_SECONDS + 4

describe('a ride on the railcar', () => {
  it('takes an hour of the village’s day and a few seconds of yours', () => {
    // 1. Set up: Arthur’s yard at ten in the morning, by somebody he has already said it all to
    const game = gameFrom(railcarSave(3), STATION)
    const left = game.shown().save.minute

    // 2. Do one thing: ride to Much Rattling
    game.session.catchRailcar('much-rattling')
    game.pass(RIDE_SECONDS / 2)
    const halfWay = game.shown()
    game.listen()
    game.pass(ARRIVED)

    // 3. Check: you sat in the railcar on the way, and got off in the lane an hour later, give or take the looking out of the window
    expect(halfWay.room).toBe('railcar')
    expect(game.shown().room).toBe('much-rattling')
    expect(game.shown().save.minute - left).toBeGreaterThanOrEqual(60)
    expect(game.shown().save.minute - left).toBeLessThan(100)
  })

  it('puts you back where you got on if the app is closed on the way, as if you had never gone', () => {
    // 1. Set up: half way there
    const game = gameFrom(railcarSave(3), STATION)
    game.session.catchRailcar('much-rattling')
    game.pass(RIDE_SECONDS / 2)

    // 2. Do one thing: look at what is kept
    const { here, save } = game.session.kept()

    // 3. Check: the yard, and not an hour later
    expect(here.room).toBe('station')
    expect(save.minute).toBeLessThan(11 * 60)
  })

  it('has the workbench to tell you about on the way home, before anything about cows', () => {
    // 1. Set up: ten different villages, the first time home from the lane, without a printer to carry
    const games = Array.from({ length: 10 }, (_, seed) => gameFrom({ ...railcarSave(seed + 1), printers: [{ id: 'printer-1', kind: 'small', job: null }] }, LANE))

    // 2. Do one thing: ride home, and listen
    const heard = games.map((game) => {
      game.session.catchRailcar('station')
      game.pass(2)
      return game.listen().join(' ')
    })

    // 3. Check: every time, and he says who sells one
    expect(heard.every(words => /workbench/.test(words) && /Dov/.test(words))).toBe(true)
  })

  it('gets you home from the lane at any hour', () => {
    // 1. Set up: ten at night, in the lane
    const game = gameFrom(railcarSave(3, { minute: 22 * 60 }), LANE)

    // 2. Do one thing: catch the last one home
    game.session.catchRailcar('station')
    game.pass(2)
    game.listen()
    game.pass(ARRIVED)

    // 3. Check: the station, still the same day
    expect(game.shown()).toMatchObject({ room: 'station', save: { day: 25 } })
  })

  it('leaves you in your own bed if you nod off down there', () => {
    // 1. Set up: two minutes to one in the lane, and no railcar caught
    const game = gameFrom(railcarSave(3, { minute: 24 * 60 + 58 }), LANE)

    // 2. Do one thing: stay up
    game.pass(5)
    const { line, room, save } = game.shown()

    // 3. Check: the next morning, in your bedroom, and it says how you got there
    expect({ room, day: save.day, line }).toEqual({ room: 'bedroom', day: 26, line: told.noddedOff[0] })
  })

  it('says what the table took first, and then plays what happens as you get off', () => {
    // 1. Set up: ten past four on a Wednesday, with the table open and left, and a village nobody has got off at yet
    const stock = { 'vent-clips': 10 }
    const save = railcarSave(11, { day: 31, minute: 16 * 60 + 10, rewards: ['lane-stall'], stock })
    const game = gameFrom({ ...save, seen: ['railcar-out', 'rail-first'] }, STATION)
    game.session.stall.tonight(game.shown().save)

    // 2. Do one thing: ride there, over closing time, and hear all of it
    game.session.catchRailcar('much-rattling')
    game.pass(2)
    game.listen()
    game.pass(ARRIVED)
    const cash = game.shown().save.cash
    const heard = game.listen()

    // 3. Check: Hilda packed it up, and then she says hello, every word
    const hello = scenes.find(({ id }) => id === 'arriving-much-rattling')!.says.map(({ words }) => words)
    expect(cash).toBeGreaterThan(100)
    expect(heard[0]).toMatch(/packed|Hilda/)
    expect(heard.slice(1)).toEqual(hello)
  })

  it('does the same if you nod off on it', () => {
    // 1. Set up: ten past midnight in the lane, with an hour on the railcar to come
    const game = gameFrom(railcarSave(3, { minute: 24 * 60 + 10 }), LANE)

    // 2. Do one thing: catch it
    game.session.catchRailcar('station')
    game.pass(2)
    game.listen()
    game.pass(ARRIVED)
    const { line, room, save } = game.shown()

    // 3. Check: the last one home took you all the way
    expect({ room, day: save.day, line }).toEqual({ room: 'bedroom', day: 26, line: told.noddedOffRiding[0] })
  })
})

describe('a day in Much Rattling, with everything else going on at home', () => {
  /** On the travelling printer, on the bench in the tea room. */
  const onTheBench = (left: number) => [{ id: 'travelling', kind: 'travelling' as const, job: { part: 'drum-foot', plastic: 'TPU' as const, bench: 'much-rattling' as const, left, takes: 60 } }]

  it('leaves a parcel on your step while you are out, and it is there to open when you are back', () => {
    // 1. Set up: half past ten in the lane, on a day the van brings three spools at eleven
    const game = gameFrom(railcarSave(3, { minute: 10 * 60 + 30, deliveries: [{ id: 'van-1', day: 25, minute: 11 * 60, spools: { PLA: 3 } }] }), LANE)

    // 2. Do one thing: stay until after it has been, then catch the railcar home
    game.waitUntil(11 * 60 + 10)
    const there = game.shown()
    game.session.catchRailcar('station')
    game.pass(2)
    const heard = game.listen()
    game.pass(ARRIVED)

    // 3. Check: nobody turned you round for it, and it is still on the step
    expect(there.room).toBe('much-rattling')
    expect(heard.join(' ')).not.toMatch(/parcel/)
    expect(game.shown()).toMatchObject({ room: 'station', save: { deliveries: [{ spools: { PLA: 3 } }] } })
  })

  it('gets on with a print in the tea room while you nod off, and has it waiting there in the morning', () => {
    // 1. Set up: ten minutes to one in the lane, and an hour of the drum foot still to print
    const game = gameFrom(railcarSave(3, { minute: 24 * 60 + 50, asked: ['drum-foot'], measured: ['drum-foot'], fitted: {}, open: [], printers: onTheBench(60) }), LANE)

    // 2. Do one thing: stay up
    game.pass(8)
    const { room, save } = game.shown()

    // 3. Check: you are in bed, and the drum foot is an hour away on the bench it was printed on
    expect(room).toBe('bedroom')
    expect(save.shelf).toEqual([expect.objectContaining({ part: 'drum-foot', bench: 'much-rattling' })])
    expect(save.printers[0]!.job).toBeNull()
  })

  it('opens again in whichever of its rooms you left it, with a print still on the bench', async () => {
    // 1. Set up: a game kept in each of the three, half way through the drum foot
    const inside = Object.values(rooms).filter(({ area }) => area === 'much-rattling').map(({ id }) => id as RoomId)
    const open = async (room: RoomId) => {
      const held = new Map<string, string>()
      const store = () => createGameStore(village, { get: async key => held.get(key) ?? null, set: async (key, value) => void held.set(key, value), remove: async key => void held.delete(key) })
      const [at] = Object.values(rooms[room].entrances)
      const game = gameFrom(railcarSave(3, { printers: onTheBench(30) }), { room, at: { x: at!.at.x, y: at!.at.y }, facing: at!.facing })
      await store().save(game.session.kept())
      return { kept: game.session.kept(), found: await store().load() }
    }

    // 2. Do one thing: open each of them again
    const all = await Promise.all(inside.map(open))

    // 3. Check: the same tile in the same room, and the print where it was
    expect(inside).toHaveLength(3)
    expect(all.map(({ found }) => found.kind)).toEqual(inside.map(() => 'loaded'))
    expect(all.map(({ found }) => found.kind === 'loaded' && found.value.here)).toEqual(all.map(({ kept }) => kept.here))
    expect(all.map(({ found }) => found.kind === 'loaded' && found.value.save.printers)).toEqual(inside.map(() => onTheBench(30)))
  })
})
