import { scenes, told } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { RIDE_SECONDS } from '@/game/ride'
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
