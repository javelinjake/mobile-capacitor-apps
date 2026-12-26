import type { Pond } from '../src/games'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { beginPond, canPlay, chooseDuck, DUCKS, fromTheHook, holdWater, HOOK_A_DUCK, hookDepth, letWaterGo, lowerHook, moveWater, nearestDuck, NUMBERS, triesLeft, underTheHook, yourDucks } from '../src/games'
import { hookedOut } from '../src/play/games'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

const onThePier = (changes: Partial<Save> = {}) => saveWith({ day: 20, fitted: fitted('hook-a-duck-rings'), ...changes })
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

  it('says whether you were too soon or too late, and lets you try again', () => {
    // 1. Set up: one duck just gone by, and the same water with the next one still some way off
    const pond = beginPond(village, onThePier())
    const [gone, coming] = [until(pond, HOOK_A_DUCK.reach), until(pond, -0.5 / pond.ducks.length)]

    // 2. Do one thing: lower the hook each time, and wait for it to come back up
    const after = [gone, coming].map(water => moveWater(lowerHook(water), TRY_TAKES + HOOK_A_DUCK.step))

    // 3. Check: nothing on it either time, for opposite reasons, and it is up and ready
    expect(after.map(({ caught, missed, misses, hook }) => [caught, missed, misses, hook])).toEqual([[null, 'late', 1, 'up'], [null, 'early', 1, 'up']])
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

  it('has a prize under every duck, and only ones with somewhere to go', () => {
    // 1. Set up: an ordinary day, a day when all nine are on your bath, and a day with room on a notice board
    const save = onThePier()
    const allNine = onThePier({ finds: Object.fromEntries(DUCKS.map(({ id }) => [id, 1])) })
    const card = { id: 'card', who: 'Olwen', item: 'plant-pots', count: 2, day: 20, pays: 9, note: 0 } as const

    // 2. Do one thing: turn over every duck
    const kinds = [beginPond(village, save), beginPond(village, allNine), beginPond(village, save, false, { ducks: ['duck-scarf'], finishes: ['silk'], card })]
      .map(({ ducks }) => ducks.map(({ number, prize }) => {
        expect(NUMBERS[number - 1]).toBe(prize.kind)
        return prize.kind
      }))

    // 3. Check: eight each time, no card without a board, and no duck once you have them all
    expect(kinds.map(({ length }) => length)).toEqual([8, 8, 8])
    expect(kinds.map(day => [...new Set(day)].sort())).toEqual([['duck', 'egg', 'finish'], ['egg', 'finish'], ['card', 'duck', 'egg', 'finish']])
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
  })
})
