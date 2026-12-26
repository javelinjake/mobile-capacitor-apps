import type { Save } from '@ld/little-fixing-core'
import { houseSteps, isHouseLit, PARTY, PARTY_ASKED, scenes, tallyOf, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/store'
import { gameFrom, mendedBut } from './play'
import { createRobot } from './robot'
import { questsAnswered } from './side-quests'

const { here } = newGame(1)
const ABOUT_THE_HOUSE = /^reward-|housewarming/

/** Everything is done that anybody ever asked for. There is only your own house, with eight things wrong with it, and money for plastic. */
const ONLY_THE_HOUSE: Partial<Save> = {
  day: 45,
  minute: 9 * 60,
  cash: 500,
  hasTicket: true,
  open: village.areas.map(({ id }) => id),
  fitted: mendedBut(),
  quests: questsAnswered(0),
  seen: scenes.map(({ id }) => id).filter(id => !ABOUT_THE_HOUSE.test(id)),
}

describe('your own house, played', () => {
  it('can all be put right by somebody who looks into what they hear, and ends with everybody round', { timeout: 60_000 }, () => {
    // 1. Set up: a late save from before any of this, and somebody who looks into anything broken
    const robot = createRobot(gameFrom(ONLY_THE_HOUSE, here).session, { looksIntoThings: true })

    // 2. Do one thing: play, until the morning after the party
    for (let turn = 0; turn < 400 && !(robot.save().seen.includes(PARTY) && robot.save().minute < 12 * 60); turn++)
      robot.doSomething()

    // 3. Check: twelve of twelve, all three things for it, the shelf filled, the drawings in the tin, hello said to all twenty three, and the lamps on for good, inside a month
    const save = robot.save()
    const lately = robot.diary.slice(-12).join('\n')
    expect(tallyOf(village, save, 'home'), lately).toEqual({ done: 12, of: 12 })
    expect(save.rewards, lately).toEqual(expect.arrayContaining(houseSteps.map(({ reward }) => reward)))
    expect(save.seen, lately).toEqual(expect.arrayContaining([PARTY_ASKED, PARTY, 'reward-home-shelf', 'reward-airing-cupboard']))
    expect(save.homeShelf.filter(Boolean)).toHaveLength(6)
    expect(save.designs).toEqual(expect.arrayContaining(houseSteps.at(-1)!.designs!))
    expect(isHouseLit(save)).toBe(true)
    // Everybody has been said hello to, wherever in the house they had got to.
    expect(save.seen.filter(id => id.startsWith('party-'))).toHaveLength(23)
    expect(save.day - 45).toBeLessThanOrEqual(7)
  })
})
