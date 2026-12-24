import type { Exercise } from '@/lib/workout/exercises'
import type { Library } from '@/lib/workout/library'
import type { SetValues } from '@/lib/workout/model'
import { describe, expect, it } from 'vitest'
import { draftFromHistory, draftFromSaved } from '@/lib/workout/drafts'
import { estimateOneRepMax, suggestNextSet, suggestStart } from '@/lib/workout/engine'
import { exercises, findExercise, patternOf, searchExercises } from '@/lib/workout/exercises'
import { defaultSettings, sessionTotals, volume } from '@/lib/workout/library'
import { feasibleLoads, stepUp } from '@/lib/workout/loads'
import { defaultMeasure, EQUIPMENT, measuresFor } from '@/lib/workout/measures'
import { activeMove, validValues } from '@/lib/workout/model'
import { kitAllows } from '@/lib/workout/profile'
import { slotAfterSwap } from '@/lib/workout/programme'
import { displaySet, parseSet, parseTime, rangeText, timeFields, timeText } from '@/lib/workout/set-values'
import { resolveSlot } from '@/lib/workout/setup'
import { readTimer } from '@/lib/workout/timer'
import catalogueV3 from './fixtures/catalogue-v3.json'
import { fixture } from './workout-fixtures'

const DAY = 86_400_000
const find = (id: string) => findExercise(id)!
const plank = find('bodyweight-plank')
const bike = find('cardio-exercise-bike')
const carry = find('dumbbells-farmers-carry')
const pullUp = find('pull-up')

type Repo = ReturnType<ReturnType<typeof fixture>['repository']>
/** One finished session of one exercise. */
async function train(db: ReturnType<typeof fixture>, repo: Repo, start: Library, exercise: Exercise, sets: SetValues[]) {
  let lib = await repo.commitLibrary(start.revision, { kind: 'add', exercise })
  for (const [i, actual] of sets.entries()) {
    if (i)
      lib = await repo.commitLibrary(lib.revision, { kind: 'next', moveId: activeMove(lib.active!).id })
    const move = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual })
  }
  lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
  db.advance(2 * DAY)
  return lib
}
const now = 1_798_000_000_000

describe('catalogue', () => {
  it('has about 170 exercises or more, one id each, and none of the first 105 changed id, name or equipment', () => {
    expect(exercises.length).toBeGreaterThanOrEqual(170)
    expect(new Set(exercises.map(e => e.id)).size).toBe(exercises.length)
    expect(new Set(exercises.map(e => `${e.equipment} ${e.name.toLowerCase()}`)).size).toBe(exercises.length)
    expect(catalogueV3).toHaveLength(105)
    for (const [id, name, equipment] of catalogueV3)
      expect(findExercise(id!)).toMatchObject({ name, equipment })
  })

  it('covers every kind of equipment, and every exercise is measured in a way its equipment allows', () => {
    for (const equipment of EQUIPMENT)
      expect(exercises.some(e => e.equipment === equipment), equipment).toBe(true)
    for (const e of exercises) {
      expect(measuresFor(e.equipment), e.id).toContain(e.measure)
      expect(e.pattern, e.id).not.toBeNull()
      expect(e.pattern === 'cardio', e.id).toBe(e.equipment === 'cardio')
    }
  })

  it('files exercises by what they train, not by what their name happens to say', () => {
    expect(patternOf(find('machine-seated-leg-curl'))).toBe('hinge')
    expect(patternOf(find('cable-pallof-press'))).toBe('core')
    expect(patternOf(find('machine-leg-press'))).toBe('squat')
    expect(patternOf(find('dumbbells-dumbbell-pullover'))).toBe('pull')
    expect(patternOf({ id: 'mine', name: 'Wobble', equipment: 'machine' })).toBeNull()
  })

  it.each([['leg press', 'machine-leg-press'], ['pull down', 'cable-lat-pulldown'], ['kb swing', 'kettlebell-swing'], ['rower', 'cardio-rowing-machine'], ['farmers walk', 'dumbbells-farmers-carry'], ['jump rope', 'cardio-skipping'], ['elliptical', 'cardio-cross-trainer'], ['dead hang', 'bodyweight-dead-hang']])('finds "%s"', (query, id) => {
    expect(searchExercises(query).map(e => e.id)).toContain(id)
  })
})

describe('measurement', () => {
  it('prefills a custom exercise from its equipment and name', () => {
    expect(defaultMeasure('barbell')).toBe('load-reps')
    expect(defaultMeasure('bodyweight')).toBe('reps')
    expect(defaultMeasure('cardio')).toBe('time')
    expect(defaultMeasure('bodyweight', 'Copenhagen plank')).toBe('time')
    expect(defaultMeasure('kettlebell', 'Bottoms up carry')).toBe('load-time')
    expect(defaultMeasure('bodyweight', 'One arm hang')).toBe('time')
    for (const lift of ['Hang power clean', 'Hang snatch', 'Snatch pull from the hang'])
      expect(defaultMeasure('barbell', lift)).toBe('load-reps')
  })

  it('accepts only the values an exercise is measured in', () => {
    const time = { reps: null, loadGrams: null, seconds: 40 }
    expect(validValues(time, plank)).toBe(true)
    expect(validValues({ ...time, loadGrams: 10_000 }, plank)).toBe(false)
    expect(validValues({ reps: 8, loadGrams: null }, plank)).toBe(false)
    expect(validValues(time, carry)).toBe(false)
    expect(validValues({ ...time, loadGrams: 24_000 }, carry)).toBe(true)
    expect(validValues({ reps: 8, loadGrams: null, seconds: 40 }, pullUp)).toBe(false)
    expect(validValues({ reps: 8, loadGrams: 10_000 }, pullUp)).toBe(true)
    expect(validValues({ reps: 8, loadGrams: 0 }, pullUp)).toBe(false)
    expect(validValues({ reps: 8, loadGrams: 10_000 }, find('machine-assisted-pull-up'))).toBe(false)
  })

  it('reads and writes time the way it is said', () => {
    expect(parseTime('', '90')).toBe(90)
    expect(parseTime('1', '')).toBe(60)
    expect(parseTime('', '')).toBeNull()
    expect(parseTime('', '0')).toBeNull()
    expect(parseTime('1.5', '')).toBeNull()
    expect(parseTime('999', '')).toBeNull()
    expect([45, 60, 90, 720, 3900].map(timeText)).toEqual(['45 s', '1 min', '1 min 30 s', '12 min', '1 h 5 min'])
    for (const total of [5, 59, 60, 61, 600, 3725]) {
      const fields = timeFields(total)
      expect(parseTime(fields.minutes, fields.seconds)).toBe(total)
    }
    expect(rangeText({ min: 20, max: 40 }, plank)).toBe('20–40 s')
    expect(rangeText({ min: 600, max: 1200 }, bike)).toBe('10–20 min')
    expect(rangeText({ min: 45, max: 75 }, plank)).toBe('45 s to 1 min 15 s')
    expect(rangeText({ min: 8, max: 8 }, pullUp)).toBe('8')
  })

  it('describes each kind of set, and an empty belt weight is simply none', () => {
    expect(displaySet({ reps: null, loadGrams: null, seconds: 45 }, plank)).toBe('45 s')
    expect(displaySet({ reps: null, loadGrams: 24_000, seconds: 40 }, carry)).toBe('40 s × 24 kg each')
    expect(displaySet({ reps: 6, loadGrams: 10_000 }, pullUp)).toBe('6 reps + 10 kg')
    expect(displaySet({ reps: 10, loadGrams: 12_500 }, find('dumbbells-goblet-squat'))).toBe('10 × 12.5 kg')
    expect(parseSet({ reps: '6', kg: '' }, pullUp)).toEqual({ reps: 6, loadGrams: null })
    expect(parseSet({ reps: '6', kg: '0' }, pullUp)).toEqual({ reps: 6, loadGrams: null })
    expect(parseSet({ reps: '6', kg: 'x' }, pullUp)).toBeNull()
    expect(parseSet({ minutes: '10', seconds: '' }, bike)).toEqual({ reps: null, loadGrams: null, seconds: 600 })
    expect(parseSet({ seconds: '40' }, carry)).toBeNull()
    expect(parseSet({ seconds: '40' }, carry, { optionalLoad: true })).toEqual({ reps: null, loadGrams: null, seconds: 40 })
  })

  it('steps along the stack, the rack or the belt the person has', () => {
    expect(feasibleLoads('machine', defaultSettings).slice(0, 3)).toEqual([5000, 10_000, 15_000])
    expect(stepUp(20_000, 'cable', { ...defaultSettings, cableStep: 5000 })).toBe(25_000)
    expect(stepUp(16_000, 'kettlebell', defaultSettings)).toBe(20_000)
    expect(feasibleLoads('cardio', defaultSettings)).toEqual([])
  })

  it('knows what a kit covers: machines need a gym, a run does not', () => {
    expect(kitAllows('dumbbells', find('machine-leg-press'))).toBe(false)
    expect(kitAllows('dumbbells', find('kettlebell-swing'))).toBe(false)
    expect(kitAllows('gym', bike)).toBe(true)
    expect(kitAllows('bodyweight', bike)).toBe(false)
    expect(kitAllows('bodyweight', find('cardio-outdoor-run'))).toBe(true)
  })
})

describe('progression for each measurement', () => {
  const suggest = (lib: Library, exercise: Exercise, range: { min: number, max: number }, at: number) => suggestStart({ history: lib.history, exercise, range, settings: defaultSettings, now: at })

  it('lengthens a hold a little at a time, then keeps it at the top', async () => {
    const db = fixture()
    const repo = db.repository()
    const hold = (seconds: number) => ({ reps: null, loadGrams: null, seconds })
    let lib = await repo.readLibrary()
    const range = { min: 20, max: 40 }
    expect(suggest(lib, plank, range, now)).toEqual({ values: hold(20), reason: 'First time: aim for 20–40 s.' })
    lib = await train(db, repo, lib, plank, [hold(30), hold(26)])
    expect(suggest(lib, plank, range, now + DAY).values).toEqual(hold(31))
    lib = await train(db, repo, lib, plank, [hold(40), hold(45)])
    expect(suggest(lib, plank, range, now + 3 * DAY)).toMatchObject({ values: hold(40), reason: expect.stringMatching(/harder version/) })
    expect(suggest(lib, plank, range, now + 30 * DAY)).toMatchObject({ values: hold(20), reason: expect.stringMatching(/Back after/) })
    expect(estimateOneRepMax(lib.history, plank.id)).toBeNull()
  })

  it('adds a minute to cardio', async () => {
    const db = fixture()
    const repo = db.repository()
    const lib = await train(db, repo, await repo.readLibrary(), bike, [{ reps: null, loadGrams: null, seconds: 660 }])
    expect(suggest(lib, bike, { min: 600, max: 1200 }, now + DAY).values.seconds).toBe(720)
  })

  it('makes a carry heavier once it lasts, never estimating a max from it', async () => {
    const db = fixture()
    const repo = db.repository()
    const walk = (seconds: number, loadGrams: number) => ({ reps: null, loadGrams, seconds })
    const range = { min: 20, max: 40 }
    let lib = await repo.readLibrary()
    expect(suggest(lib, carry, range, now).values).toEqual(walk(20, 2500))
    lib = await train(db, repo, lib, carry, [walk(40, 20_000), walk(41, 20_000)])
    expect(suggest(lib, carry, range, now + DAY)).toEqual({ values: walk(20, 22_500), reason: 'Every set reached 40 s last time: one step heavier.' })
    lib = await train(db, repo, lib, carry, [walk(15, 22_500)])
    expect(suggest(lib, carry, range, now + 3 * DAY)).toEqual({ values: walk(20, 22_500), reason: 'Short of 20 s last time: same weight, aim for 20 s.' })
    expect(estimateOneRepMax(lib.history, carry.id)).toBeNull()
  })

  it('keeps a belt weight on pull-ups and adds to it only at the top of the range', async () => {
    const db = fixture()
    const repo = db.repository()
    const range = { min: 5, max: 8 }
    let lib = await train(db, repo, await repo.readLibrary(), pullUp, [{ reps: 6, loadGrams: 10_000 }, { reps: 5, loadGrams: 10_000 }])
    expect(suggest(lib, pullUp, range, now + DAY).values).toEqual({ reps: 6, loadGrams: 10_000 })
    lib = await train(db, repo, lib, pullUp, [{ reps: 8, loadGrams: 10_000 }])
    expect(suggest(lib, pullUp, range, now + 3 * DAY)).toEqual({ values: { reps: 5, loadGrams: 12_500 }, reason: 'Every set reached 8 reps with 10 kg added: 2.5 kg more.' })
    // The extra is not the load lifted, so it says nothing about a best single.
    expect(estimateOneRepMax(lib.history, pullUp.id)).toBeNull()
  })

  it('answers the last timed set: well short takes weight off a carry, and an unloaded hold just says so', async () => {
    const repo = fixture().repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: carry })
    const move = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'target', moveId: move.id, targetSets: 3, target: { reps: null, loadGrams: 20_000, seconds: 40 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual: { reps: null, loadGrams: 20_000, seconds: 30 } })
    expect(suggestNextSet(activeMove(lib.active!), defaultSettings)).toEqual({ values: { reps: null, loadGrams: 17_500, seconds: 40 }, reason: '10 s short last set: one step lighter.' })
    const hold = { ...activeMove(lib.active!), exercise: plank, target: { reps: null, loadGrams: null, seconds: 40 }, sets: [{ ...activeMove(lib.active!).sets[0]!, actual: { reps: null, loadGrams: null, seconds: 30 } }] }
    expect(suggestNextSet(hold, defaultSettings)).toEqual({ values: { reps: null, loadGrams: null, seconds: 40 }, reason: '10 s short of target last set.' })
  })
})

describe('totals, plans and swaps', () => {
  it('counts weight by how it is held, adds belt weight, and reports time on its own', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.readLibrary()
    lib = await train(db, repo, lib, find('dumbbells-goblet-squat'), [{ reps: 10, loadGrams: 12_000 }])
    lib = await train(db, repo, lib, find('dumbbell-press'), [{ reps: 10, loadGrams: 12_000 }])
    lib = await train(db, repo, lib, pullUp, [{ reps: 5, loadGrams: 10_000 }])
    lib = await train(db, repo, lib, carry, [{ reps: null, loadGrams: 20_000, seconds: 40 }])
    lib = await train(db, repo, lib, find('push-up'), [{ reps: 12, loadGrams: null }])
    expect(lib.history.map(volume)).toEqual([120, 240, 50, 0, 0])
    expect(lib.history.map(sessionTotals)).toEqual([['120 kg'], ['240 kg'], ['50 kg'], ['40 s timed'], []])
  })

  it('turns timed work into a saved workout and a programme day without inventing reps', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await train(db, repo, await repo.readLibrary(), plank, [{ reps: null, loadGrams: null, seconds: 30 }, { reps: null, loadGrams: null, seconds: 50 }])
    lib = await repo.commitLibrary(lib.revision, { kind: 'save-template', workoutId: lib.history[0]!.id, name: 'Core' })
    expect(draftFromSaved(lib.saved[0]!).days[0]!.slots[0]).toMatchObject({ min: 50, max: 60 })
    expect(draftFromHistory(lib.history[0]!, 'Core').days[0]!.slots[0]).toMatchObject({ exercise: { measure: 'time' }, min: 30, max: 50 })
    lib = await repo.commitLibrary(lib.revision, { kind: 'repeat', templateId: lib.saved[0]!.id })
    expect(activeMove(lib.active!).target).toEqual({ reps: null, loadGrams: null, seconds: 50 })
  })

  it('a swap keeps the range only while the unit means the same', () => {
    const slot = { sets: 3, min: 8, max: 12 }
    expect(slotAfterSwap(slot, find('bodyweight-dead-bugs'), plank)).toEqual({ sets: 3, min: 20, max: 40 })
    expect(slotAfterSwap(slot, find('back-squat'), find('machine-leg-press'))).toEqual(slot)
    expect(slotAfterSwap({ sets: 3, min: 20, max: 40 }, plank, bike)).toEqual({ sets: 1, min: 600, max: 1200 })
    expect(resolveSlot({ exercise: 'cardio-exercise-bike', swaps: ['cardio-outdoor-run'], sets: 1, min: 480, max: 720 }, 'dumbbells')).toMatchObject({ exercise: { id: 'cardio-outdoor-run' }, min: 480, max: 720, missing: false })
  })

  it('replacing a move mid-session keeps its reps but not another exercise\'s weight', async () => {
    const repo = fixture().repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('bench-press') })
    const move = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'target', moveId: move.id, targetSets: 4, target: { reps: 8, loadGrams: 60_000 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find('push-up'), replaceId: move.id })
    expect(activeMove(lib.active!)).toMatchObject({ exercise: { id: 'push-up' }, targetSets: 4, target: { reps: 8, loadGrams: null } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: plank, replaceId: activeMove(lib.active!).id })
    expect(activeMove(lib.active!)).toMatchObject({ exercise: { id: 'bodyweight-plank' }, target: null })
  })
})

describe('the set timer', () => {
  async function open(exercise: Exercise) {
    const db = fixture()
    const repo = db.repository()
    const lib = await repo.commitLibrary(0, { kind: 'add', exercise })
    return { db, repo, lib, setId: activeMove(lib.active!).pendingSetId! }
  }

  it('reads a stored start, so time passes through a lock and a relaunch, and logging clears it', async () => {
    const { db, repo, setId, ...rest } = await open(plank)
    let lib = await repo.commitLibrary(rest.lib.revision, { kind: 'timer-start', setId, targetSeconds: 40 })
    const started = lib.active!.timer!
    expect(started.startedAt - now).toBe(5000)
    expect(readTimer(started, now)).toEqual({ startsIn: 5, elapsed: 0, running: true, reachedTarget: false })
    db.advance(47_300)
    // A new repository on the same storage is a relaunch.
    lib = await db.repository().readLibrary()
    expect(readTimer(lib.active!.timer!, now + 47_300)).toEqual({ startsIn: 0, elapsed: 42, running: true, reachedTarget: true })
    lib = await repo.commitLibrary(lib.revision, { kind: 'timer-stop' })
    expect(readTimer(lib.active!.timer!, now + 999_000)).toMatchObject({ elapsed: 42, running: false })
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: activeMove(lib.active!).id, setId, actual: { reps: null, loadGrams: null, seconds: 42 } })
    expect(lib.active!.timer).toBeNull()
  })

  it('stopping before it starts times nothing, cardio starts at once, and leaving the set drops the clock', async () => {
    const { repo, setId, ...rest } = await open(plank)
    let lib = await repo.commitLibrary(rest.lib.revision, { kind: 'timer-start', setId, targetSeconds: null })
    lib = await repo.commitLibrary(lib.revision, { kind: 'timer-stop' })
    expect(lib.active!.timer).toBeNull()
    lib = await repo.commitLibrary(lib.revision, { kind: 'timer-start', setId, targetSeconds: null })
    lib = await repo.commitLibrary(lib.revision, { kind: 'skip', moveId: activeMove(lib.active!).id })
    expect(lib.active!.timer).toBeNull()
    const cardio = await open(bike)
    const riding = await cardio.repo.commitLibrary(cardio.lib.revision, { kind: 'timer-start', setId: cardio.setId, targetSeconds: 600 })
    expect(riding.active!.timer!.startedAt).toBe(now)
  })

  it('refuses a clock on work that is not timed', async () => {
    const { repo, setId, lib } = await open(find('bench-press'))
    await expect(repo.commitLibrary(lib.revision, { kind: 'timer-start', setId, targetSeconds: 40 })).rejects.toThrow()
  })
})
