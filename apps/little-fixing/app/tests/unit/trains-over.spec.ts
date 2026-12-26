import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { TOWER } from '@/world/art/villages/much-rattling/layout'
import { TRAIN_WINDOWS } from '@/world/art/villages/much-rattling/viaduct'
import { shakeAt } from '@/world/camera'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import { rattles, trainLight, trainOverAt } from '@/world/places/villages/much-rattling/trains'
import { standInCanvas } from './canvas'
import { goneIn, railcarSave } from './down-the-line'

beforeEach(() => {
  vi.restoreAllMocks()
  standInCanvas()
})

const LANE = places['much-rattling']!
function saveAt(minute: number, pads = false): Save {
  const { save } = newGame(1)
  const patch = railcarSave(4, { minute })
  return { ...save, ...patch, fitted: { ...patch.fitted, ...pads ? goneIn(['viaduct-pads'], 24) : {} } }
}
/** Four seconds of it, thirty times a second. */
function watch<Seen>(look: (moment: Pick<Moment, 'save' | 'now' | 'isCalm'>) => Seen, save: Save, isCalm = false, from = 0): Seen[] {
  return Array.from({ length: 120 }, (_, frame) => look({ save, now: from + frame / 30, isCalm }))
}
/** How far down the whole picture is, the way the scene asks. */
const picture = ({ save, now, isCalm }: Pick<Moment, 'save' | 'now' | 'isCalm'>) => shakeAt(now, !isCalm && !!LANE.shakes?.(save))

describe('a train going over Much Rattling', () => {
  it('shakes the picture by one pixel, until the pads are in', () => {
    // 1. Set up: eleven o’clock on the dot before the pads, ten minutes past, and eleven o’clock with the pads in
    const saves = [saveAt(11 * 60), saveAt(11 * 60 + 10), saveAt(11 * 60, true)]

    // 2. Do one thing: watch each for four seconds
    const [over, between, quiet] = saves.map(save => new Set(watch(picture, save)))

    // 3. Check: up and down by a pixel, and then not at all
    expect([...over!].toSorted()).toEqual([0, 1])
    expect([...between!]).toEqual([0])
    expect([...quiet!]).toEqual([0])
  })

  it('moves nothing by itself with “Steady lights” on, and is still there to see', () => {
    // 1. Set up: eleven o’clock, with things kept still
    const save = saveAt(11 * 60)

    // 2. Do one thing: watch the picture, something loose, and the train
    const seen = [picture, rattles(3), trainOverAt].map(look => new Set(watch(look as typeof trainOverAt, save, true, 100).map(at => JSON.stringify(at))))

    // 3. Check: each of them is in one place the whole time, and the train is one of them
    expect(seen.map(({ size }) => size)).toEqual([1, 1, 1])
    expect(trainOverAt({ save, now: 105, isCalm: true })).not.toBeNull()
  })

  it('can be seen from the road as well: its shadow going over by day, and its windows after dark', () => {
    // 1. Set up: the two of them, on the hour at noon and at ten at night, and between trains, with things kept still
    const below = ['train-shade', 'train-lights'].map(name => LANE.sprites.find(sprite => sprite.name === name)!)
    const you = { x: 10, y: 8 }
    const moments: Moment[] = [[12 * 60, 0], [22 * 60, 1], [12 * 60 + 30, 0]].map(([minute, lamps], index) => ({ save: saveAt(minute!), now: 300 + index, isCalm: true, lamps: lamps!, you }))

    // 2. Do one thing: see which of them there is each time
    const seen = moments.map(moment => below.map(sprite => (poseOf(sprite, moment)?.alpha ?? 0) > 0))

    // 3. Check: the shadow, the lights, and neither. Both go wherever the train does
    expect(seen).toEqual([[true, false], [false, true], [false, false]])
    expect(below.map(sprite => sprite.at!(moments[0]!).x)).toEqual([trainOverAt(moments[0]!), trainOverAt(moments[0]!)])
  })

  it('has its windows lit after dark, but for the ones behind the tower', () => {
    // 1. Set up: a train at ten at night, somewhere to the right of the tower and then half way past it
    const moment: Moment = { save: saveAt(22 * 60), now: 400, isCalm: true, lamps: 1, you: { x: 10, y: 8 } }
    const [clear, past] = [600, 100].map(left => trainLight('train', () => left).find(({ isLit }) => isLit)!)

    // 2. Do one thing: see which windows are left out of each, at night and at noon
    const left = [clear!, past!].map(sprite => poseOf(sprite, moment)!.look.split(' ').filter(Boolean).map(Number))
    const byDay = poseOf(past!, { ...moment, lamps: 0 })

    // 3. Check: none, and then a few in a row, which are the ones where the tower is. By day no window is lit at all
    expect(left[0]).toEqual([])
    expect(left[1]!.length).toBeGreaterThan(1)
    expect(left[1]!.length).toBeLessThan(6)
    const middle = TOWER.x + TOWER.width / 2
    expect(left[1]!.map(window => Math.abs(100 + TRAIN_WINDOWS.lefts[window]! + TRAIN_WINDOWS.wide / 2 - middle) < TOWER.width / 2)).not.toContain(false)
    expect(byDay).toBeNull()
  })

  it('comes in at one side and goes out at the other, once an hour', () => {
    // 1. Set up: ten to eleven, and then eleven
    trainOverAt({ save: saveAt(10 * 60 + 50), now: 199, isCalm: false })

    // 2. Do one thing: watch it come
    const xs = watch(trainOverAt, saveAt(11 * 60), false, 200)

    // 3. Check: it only ever goes left, and it has gone before the hour’s rattle is over
    const seen = xs.filter(x => x !== null)
    expect(seen).toEqual(seen.toSorted((a, b) => b - a))
    expect(seen[0]).toBeGreaterThan(600)
    expect(xs.at(-1)).toBeNull()
  })
})
