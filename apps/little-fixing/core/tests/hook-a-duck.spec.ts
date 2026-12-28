import type { Pond } from '../src/games'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { beginPond, canPlay, chooseDuck, DUCKS, fromTheHook, holdWater, HOOK_A_DUCK, hookDepth, isComing, letWaterGo, lowerHook, moveWater, nearestDuck, NUMBERS, prizesToday, triesLeft, underTheHook, yourDucks } from '../src/games'
import { hookedOut } from '../src/play/games'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

const onThePier = (changes: Partial<Save> = {}) => saveWith({ day: 20, fitted: fitted('hook-a-duck-rings', 'stall-pegs'), ...changes })
const TRY_TAKES = HOOK_A_DUCK.hookTakes * 2 + HOOK_A_DUCK.hookWaits
/** Lets the water run until one of the ducks is this far from the hook, as a share of once round. */
function until(pond: Pond, far: number): Pond {
  let now = pond
  for (let ms = 0; ms < HOOK_A_DUCK.roundTakes; ms += HOOK_A_DUCK.step) {
    if (now.ducks.some((_, duck) => Math.abs(fromTheHook(now, duck) - far) < 0.002))
      return now
    now = moveWater(now, HOOK_A_DUCK.step)
  }
  throw new Error(`No duck is ever ${far} from the hook`)
}
/** As far as a duck goes while the hook is on its way down. */
const ON_THE_WAY = HOOK_A_DUCK.hookTakes / HOOK_A_DUCK.roundTakes

describe('hook a duck', () => {
  it('has the duck you can see under the hook at the moment you press, though it goes on a little as the hook comes down', () => {
    // 1. Set up: a ring exactly under it
    const pond = until(beginPond(village, onThePier()), 0)

    // 2. Do one thing: press then, and a tenth of a second after
    const caught = [0, 100].map(late => moveWater(lowerHook(moveWater(pond, late)), TRY_TAKES).caught)

    // 3. Check: that one, both times
    expect(caught).toEqual([nearestDuck(pond), nearestDuck(pond)])
  })

  it('has a ring under the hook when you lower it as one comes along', () => {
    // 1. Set up: a duck that will be right there by the time the hook is down
    const pond = until(beginPond(village, onThePier()), -ON_THE_WAY)

    // 2. Do one thing: lower the hook, and wait for it
    const after = moveWater(lowerHook(pond), HOOK_A_DUCK.hookTakes + HOOK_A_DUCK.step)

    // 3. Check: it is on the hook, and it was the one that was coming
    expect(after.caught).toBe(nearestDuck(pond))
    expect(hookDepth(after)).toBe(1)
  })

  it('can be hooked by ear: press when you hear one coming, up to half a second after, and you have it', () => {
    // 1. Set up: a frame at a time, until there is the sound of one coming
    const FRAME = 16
    let pond = beginPond(village, onThePier())
    for (let next = moveWater(pond, FRAME); !isComing(pond, next); next = moveWater(next, FRAME))
      pond = next
    pond = moveWater(pond, FRAME)

    // 2. Do one thing: press at once, as quickly as most people can, and rather slowly
    const caught = [0, 250, 500].map(late => moveWater(lowerHook(moveWater(pond, late)), TRY_TAKES).caught)

    // 3. Check: that duck each time, and one sound for each duck in once round
    let sounds = 0
    for (let ms = 0, now = pond; ms < HOOK_A_DUCK.roundTakes; ms += FRAME) {
      const next = moveWater(now, FRAME)
      sounds += isComing(now, next) ? 1 : 0
      now = next
    }
    expect(caught).toEqual([nearestDuck(pond), nearestDuck(pond), nearestDuck(pond)])
    expect(sounds).toBe(8)
  })

  it('says whether you were too soon or too late, and lets you try again', () => {
    // 1. Set up: one duck just gone by, one gone by a little longer but still the nearer of the two, and the next one still some way off
    const pond = beginPond(village, onThePier())
    const [gone, longer, coming] = [until(pond, HOOK_A_DUCK.reach), until(pond, 0.036), until(pond, -0.5 / pond.ducks.length)]

    // 2. Do one thing: lower the hook each time, and wait for it to come back up
    const after = [gone, longer, coming].map(water => moveWater(lowerHook(water), TRY_TAKES + HOOK_A_DUCK.step))

    // 3. Check: nothing on it either time, for opposite reasons, and it is up and ready
    expect(after.map(({ caught, missed, misses, hook }) => [caught, missed, misses, hook])).toEqual([[null, 'late', 1, 'up'], [null, 'late', 1, 'up'], [null, 'early', 1, 'up']])
  })

  it('takes no notice of the clock with the water held', () => {
    // 1. Set up: the water held, with a duck chosen
    const pond = chooseDuck(beginPond(village, onThePier(), true), 5)

    // 2. Do one thing: leave it for a moment and for an hour, and lower the hook each time
    const waited = [0, 700, 3_600_000].map(ms => moveWater(pond, ms))
    const hooked = waited.map(water => moveWater(lowerHook(water), 5_000))

    // 3. Check: nothing has moved, and it is the one you chose whenever you do it
    expect(waited.every(water => water === pond)).toBe(true)
    expect(hooked.map(({ caught }) => caught)).toEqual([5, 5, 5])
    expect(new Set(hooked).size).toBe(3)
    expect(hooked[1]).toEqual(hooked[0])
  })

  it('puts the hook over the nearest duck when you hold the water, and over any other you like', () => {
    // 1. Set up: water that has been running for a while, and a hook on its way down over nothing
    const running = lowerHook(until(beginPond(village, onThePier()), -0.5 / 8))
    const nearest = nearestDuck(running)

    // 2. Do one thing: hold it, and go one duck on, then all the way round the other way
    const held = holdWater(running)
    const [next, back] = [chooseDuck(held, nearest + 1), chooseDuck(chooseDuck(held, 0), -1)]

    // 3. Check: the hook came back up and it was not a try, and there is no end to go past
    expect([held.over, held.hook, held.misses]).toEqual([nearest, 'up', 0])
    expect([underTheHook(next), underTheHook(back)]).toEqual([(nearest + 1) % 8, 7])
    expect(letWaterGo(held).isHeld).toBe(false)
  })

  it('is the very same pond whenever there is nothing for a press to do', () => {
    // 1. Set up: water running, a hook on its way down, water held, and a duck on the hook
    const running = beginPond(village, onThePier())
    const [lowering, held] = [lowerHook(running), holdWater(running)]
    const caught = lowerHook(held)

    // 2. Do one thing: press everything that means nothing at each of them
    const after = [
      [running, chooseDuck(running, 3), letWaterGo(running)],
      [lowering, lowerHook(lowering)],
      [held, holdWater(held), chooseDuck(held, held.over), moveWater(held, 500)],
      [caught, holdWater(caught), letWaterGo(caught), chooseDuck(caught, 3), lowerHook(caught), moveWater(caught, 500)],
    ]

    // 3. Check: not one new pond among them, and a duck on the hook stays on it with the water running as well
    expect(after.map(([pond, ...others]) => others.every(other => other === pond))).toEqual(after.map(() => true))
    const onIt = { ...caught, isHeld: false }
    expect([moveWater(onIt, 500) === onIt, holdWater(onIt) === onIt]).toEqual([true, true])
  })

  it('has the ducks in another order tomorrow, and in the same one however often you look today', () => {
    // 1. Set up: ten days
    const days = Array.from({ length: 10 }, (_, index) => onThePier({ day: 20 + index }))
    const order = (save: Save) => beginPond(village, save).ducks.map(({ number }) => number).join('')

    // 2. Do one thing: look at the water on each, twice
    const [first, again] = [days.map(order), days.map(order)]

    // 3. Check: the same the second time, and there is no learning which duck to pick
    expect(again).toEqual(first)
    expect(new Set(first).size).toBeGreaterThan(7)
  })

  it('has a prize under every duck, and only ones with somewhere to go', () => {
    // 1. Set up: an ordinary day, a day when all nine are on your bath, a day with room on a notice board, and one before there is a stall
    const save = onThePier()
    const noStall = onThePier({ day: 5, fitted: fitted('hook-a-duck-rings') })
    const allNine = onThePier({ finds: Object.fromEntries(DUCKS.map(({ id }) => [id, 1])) })
    const noBoard = (at: Save) => beginPond(village, at, false, prizesToday(village, at, 'hook-a-duck', false))
    const card = { id: 'card', who: 'Olwen', item: 'plant-pots', count: 2, day: 20, pays: 9, note: 0 } as const

    // 2. Do one thing: turn over every duck
    const kinds = [noBoard(save), noBoard(allNine), beginPond(village, save, false, { ducks: ['duck-scarf'], finishes: ['silk'], card }), noBoard(noStall)]
      .map(({ ducks }) => ducks.map(({ number, prize }) => {
        expect(NUMBERS[number - 1]).toBe(prize.kind)
        return prize.kind
      }))

    // 3. Check: eight each time, no card without a board, no duck once you have them all, and no spool with no stall to use it for
    expect(kinds.map(({ length }) => length)).toEqual([8, 8, 8, 8])
    expect(kinds.map(day => [...new Set(day)].sort())).toEqual([['duck', 'egg', 'finish'], ['egg', 'finish'], ['card', 'duck', 'egg', 'finish'], ['duck', 'egg']])
  })

  it('is over when you have hooked one, and the prize is yours', () => {
    // 1. Set up: a duck with a 1 under it, on the hook
    const save = onThePier()
    const pond = beginPond(village, save, true)
    const caught = lowerHook(chooseDuck(pond, pond.ducks.findIndex(({ number }) => number === 1)))

    // 2. Do one thing: turn it over, twice
    const once = hookedOut(village, save, caught).save
    const twice = hookedOut(village, once, caught).save

    // 3. Check: one more duck, counted once, and no more goes until tomorrow
    expect(yourDucks(once)).toHaveLength(1)
    expect(Object.values(once.finds)).toEqual([1])
    expect(once.goes['hook-a-duck']).toEqual({ day: 20, tries: 1, won: 'duck' })
    expect(twice).toBe(once)
    expect([canPlay(village, once, 'hook-a-duck'), canPlay(village, { ...once, day: 21 }, 'hook-a-duck')]).toEqual([false, true])
  })

  it('keeps the tries you had left when you close it half way, and is over after three', () => {
    // 1. Set up: a hook with nothing on it
    const nothing = { ducks: beginPond(village, onThePier()).ducks, caught: null }

    // 2. Do one thing: miss, four times
    const saves = [1, 2, 3, 4].reduce((all, _) => [...all, hookedOut(village, all.at(-1)!, nothing).save], [onThePier()])

    // 3. Check: three, two, one and none left, and a fourth miss is not even written down
    expect(saves.map(save => triesLeft(village, save, 'hook-a-duck'))).toEqual([3, 2, 1, 0, 0])
    expect(saves[3]!.goes['hook-a-duck']).toEqual({ day: 20, tries: 3, won: 'nothing' })
    expect(saves[4]).toBe(saves[3])
    expect(triesLeft(village, onThePier({ goes: { 'hook-a-duck': { day: 20, tries: 9 } } }), 'hook-a-duck')).toBe(0)
  })
})
