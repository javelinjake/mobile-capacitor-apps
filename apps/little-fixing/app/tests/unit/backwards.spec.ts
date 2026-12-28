import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { everyPart, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import { goesTheOtherWay } from '@/world/places/backwards'
import { setStage } from '@/world/stage'
import { standInCanvas } from './canvas'
import { pretendScene } from './pretend-scene'
import { questsAnswered } from './side-quests'

// Phaser itself will not start without a screen, and all the stage asks of it is a number.
vi.mock('phaser', () => ({ BlendModes: { MULTIPLY: 1 } }))

beforeEach(standInCanvas)
afterEach(() => vi.restoreAllMocks())

/** Everything mended, the light has been round, and Mrs Lall plays her second tune to the street. */
const right: Save = {
  ...newGame(1).save,
  day: 41,
  minute: 10 * 60,
  seen: ['the-light'],
  fitted: Object.fromEntries(everyPart(village).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])),
  quests: questsAnswered(0),
}
const backwards = (part: string): Save => ({ ...right, fitted: { ...right.fitted, [part]: { ...right.fitted[part]!, mistake: 'backwards' } } })

/** The cable car, a little way up and level. */
const UP_IT_GOES = { x: 0, y: -40, tilt: 0 }

/** Everything in the village that a gear of yours turns: where it is, what it is called, and how often it moves. */
const TURNING: { part: string, room: RoomId, name: string, every: number, during?: Partial<Moment> }[] = [
  { part: 'dome-wheel', room: 'dome', name: 'wheel', every: 0.2 },
  { part: 'lens-gear', room: 'lens-room', name: 'lens', every: 0.3 },
  { part: 'lens-gear', room: 'lens-room', name: 'lens-lit', every: 0.3 },
  { part: 'lens-gear', room: 'lens-room', name: 'lens-ring', every: 0.3 },
  { part: 'lens-gear', room: 'lens-room', name: 'arms', every: 0.6 },
  { part: 'drum-gears', room: 'flats', name: 'quest-second-drum', every: 0.4 },
  { part: 'mill-wheel', room: 'nether-creak', name: 'wheel', every: 0.12 },
  { part: 'mill-wheel', room: 'nether-creak', name: 'whirligig', every: 0.09 },
  { part: 'mill-wheel', room: 'nether-creak', name: 'roundabout', every: 0.16 },
  { part: 'mill-wheel', room: 'mill', name: 'works', every: 0.12 },
  { part: 'mill-wheel', room: 'mill', name: 'shaft', every: 0.1 },
  { part: 'mill-wheel', room: 'ferry-house', name: 'gramophone', every: 0.2 },
  { part: 'butter-churn', room: 'mill', name: 'churn', every: 0.22 },
  { part: 'ski-lift-gate', room: 'top-station', name: 'gate', every: 0.45 },
  // It only goes round while the cable car is on its way.
  { part: 'cable-car', room: 'great-wobbling', name: 'winch', every: 0.1, during: { car: UP_IT_GOES } },
]
const sprite = (room: RoomId, name: string) => places[room]!.sprites.find(one => one.name === name)!
function watch(room: RoomId, name: string, save: Save, every: number, during: Partial<Moment> = {}) {
  return Array.from({ length: 5 }, (_, index) => poseOf(sprite(room, name), { save, now: (index + 0.5) * every, isCalm: false, lamps: 1, you: { x: 0, y: 0 }, ...during }))
}

describe('a thing with its gears the wrong way round', () => {
  it('goes through the same looks as it should, from the last to the first', () => {
    // 1. Set up: the dome’s wheel, all of the light, Mrs Lall’s drum, everything on the mill’s axle, and the gate and the winch up the mountain, the right way round and the wrong one
    // 2. Do one thing: watch each of them take a few steps
    const seen = TURNING.map(({ part, room, name, every, during }) => ({
      name,
      forwards: watch(room, name, right, every, during).map(pose => pose!.look),
      back: watch(room, name, backwards(part), every, during).map(pose => pose!.look),
    }))

    // 3. Check: they start alike, they are never still, and what comes second one way comes last the other
    for (const { name, forwards, back } of seen) {
      expect(back[0], name).toBe(forwards[0])
      expect(new Set(back).size, name).toBeGreaterThan(2)
      expect(back, name).not.toEqual(forwards)
    }
    const [wheel] = seen
    expect(wheel!.back.slice(0, 4)).toEqual([wheel!.forwards[0], ...wheel!.forwards.slice(1, 4).toReversed()])
  })

  it('sends everything on the belt back to where it came from', () => {
    // 1. Set up: the first box on the belt, a second apart
    const where = (save: Save, isCalm = false) => [1, 2].map(now => sprite('works', 'load-0').at!({ save, now, isCalm, lamps: 0, you: { x: 0, y: 0 } }).x)

    // 2. Do one thing: see which way it goes
    const [should, does, still] = [where(right), where(backwards('belt-roller')), where(backwards('belt-roller'), true)]

    // 3. Check: left when it is right, right when it is backwards, and nowhere when things should be still
    expect(should[1]).toBeLessThan(should[0]!)
    expect(does[1]).toBeGreaterThan(does[0]!)
    expect(still[1]).toBe(still[0])
  })

  it('takes the empty place in the ring round the other way too, once a piece of it has split', () => {
    // 1. Set up: a lens gear in the wrong plastic, which has cracked, the right way round and the wrong one
    const cracked = (save: Save): Save => ({ ...save, asked: ['lens-gear'], fitted: { ...save.fitted, 'lens-gear': { ...save.fitted['lens-gear']!, plastic: 'PLA' } } })
    const gap = (save: Save) => watch('lens-room', 'lens-ring', cracked(save), 0.6).map(pose => pose!.look)

    // 2. Do one thing: see where the empty place is, a step at a time
    const [forwards, back] = [gap(right), gap(backwards('lens-gear'))]

    // 3. Check: from the same place, sixty-four steps in all the way round, one goes up in twos and the other down
    expect(forwards).toEqual(['7/0', '7/2', '7/4', '7/6', '7/8'])
    expect(back).toEqual(['7/0', '7/62', '7/60', '7/58', '7/56'])
  })

  it('has its mark where you can see it: on the front of the ring, and not behind the lens', () => {
    // 1. Set up: the top of the lighthouse, with the gears left going backwards
    const { scene, images } = pretendScene()
    const stage = setStage(scene, 'lens-room')

    // 2. Do one thing: draw it
    stage.draw({ save: backwards('lens-gear'), now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }, { part: null, since: 0 })

    // 3. Check: one mark, the arrow that comes back, half a pixel from where the ring says
    const marks = images.filter(({ key, isShown }) => isShown && key.includes('/mark/'))
    const { x, y } = sprite('lens-room', 'lens-ring').mark!
    expect(marks.map(({ key }) => key)).toEqual(['lens-room/mark/backwards/quiet'])
    expect(marks.map(mark => [mark.x, mark.y])).toEqual([[x + 0.5, y + 0.5]])
  })

  it('is only the one you left like that', () => {
    // 1. Set up: a belt that goes backwards
    const save = backwards('belt-roller')

    // 2. Do one thing: ask about all of them
    const others = everyPart(village).filter(({ id }) => goesTheOtherWay(id, save)).map(({ id }) => id)

    // 3. Check: the belt, and nothing else
    expect(others).toEqual(['belt-roller'])
  })
})
