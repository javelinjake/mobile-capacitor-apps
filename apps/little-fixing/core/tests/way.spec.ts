import type { Lay } from '../src/bench/way'
import { describe, expect, it } from 'vitest'
import { LAYS, laysThatHold, minutesLaid, rightLay, way } from '../src/bench/way'
import { find, isDone } from '../src/rules/items'
import { fit } from '../src/rules/jobs'
import { village } from '../src/rules/village'
import { atTheBench, playing } from './bench-start'
import { saveWith } from './save-with'

const laid = (id: string, lay: Lay) => way.result(playing(way.move, way.begin(atTheBench(id)), [{ kind: 'lay', lay }, { kind: 'done' }]))
/** As the plan has it: the way to lay each of the seven. */
const RIGHT: Record<string, Lay> = {
  'claw-finger': 'flat',
  'ghost-train-jaw': 'side',
  'candyfloss-guard': 'flat',
  'helter-skelter-hooks': 'side',
  'stall-pegs': 'flat',
  'signal-lever-cap': 'standing',
  'works-door-crank': 'side',
}

describe('which way up', () => {
  it('has one way that is neat, one that is fine and one that snaps, for each of the seven repairs', () => {
    // 1. Set up: every repair in the village with a way up
    const repairs = village.parts.filter(part => part.way).map(({ id }) => id)

    // 2. Do one thing: print each of them all three ways
    const results = repairs.map(id => LAYS.map(lay => laid(id, lay)).sort())

    // 3. Check: it is the seven in the plan, one of each every time, and the neat one is the plan’s
    expect(repairs.sort()).toEqual(Object.keys(RIGHT).sort())
    expect(results).toEqual(repairs.map(() => ['fine', 'neat', 'snapped']))
    expect(Object.entries(RIGHT).map(([id, lay]) => laid(id, lay))).toEqual(repairs.map(() => 'neat'))
  })

  it('snaps when the layers are pulled apart, and is only fine when it needs props', () => {
    // 1. Set up: the signal lever cap, pulled along its height, that overhangs on its side
    const { way: facts } = find(village, 'signal-lever-cap')

    // 2. Do one thing: print it flat, with its height pointing up, and then on its side
    const [flat, side] = [laid('signal-lever-cap', 'flat'), laid('signal-lever-cap', 'side')]

    // 3. Check: flat, the layers are stacked the way it gets pulled
    expect(facts).toEqual({ pull: 'height', props: 'width' })
    expect([flat, side]).toEqual(['snapped', 'fine'])
  })

  it('lets you bend one and see, for nothing, before you choose', () => {
    // 1. Set up: a stall peg, put down each way in turn
    const start = way.begin(atTheBench('stall-pegs'))

    // 2. Do one thing: bend one every time
    const after = playing(way.move, start, LAYS.flatMap(lay => [{ kind: 'lay', lay } as const, { kind: 'bend' } as const]))

    // 3. Check: it remembers which you have bent, two of them hold, and nothing is settled by trying
    expect(after.bent).toEqual(['flat', 'side', 'standing'])
    expect(laysThatHold(after.way)).toEqual(['flat', 'side'])
    expect(way.result(after)).toBeNull()
  })

  it('does nothing until it has been put down, and nothing once it is printed', () => {
    // 1. Set up: one still in your hand, and one that is done
    const inHand = way.begin(atTheBench('claw-finger'))
    const printed = playing(way.move, inHand, [{ kind: 'lay', lay: 'side' }, { kind: 'done' }])

    // 2. Do one thing: bend and print the first, and turn the second over
    const after = [way.move(inHand, { kind: 'bend' }), way.move(inHand, { kind: 'done' }), way.move(printed, { kind: 'lay', lay: 'flat' })]

    // 3. Check: the very same thing comes back
    expect(after[0]).toBe(inHand)
    expect(after[1]).toBe(inHand)
    expect(after[2]).toBe(printed)
  })

  it('is neat in one press the usual way', () => {
    // 1. Set up: all seven, from somebody who has done this before
    const starts = Object.keys(RIGHT).map(id => way.begin(atTheBench(id)))

    // 2. Do one thing: press “The usual way”
    const after = starts.map(start => way.move(start, { kind: 'usual' }))

    // 3. Check: every one is neat, and lying the right way
    expect(after.map(way.result)).toEqual(starts.map(() => 'neat'))
    expect(after.map(({ lay }) => lay)).toEqual(starts.map(({ way: facts }) => rightLay(facts)))
  })

  it('takes a third longer with props, and no longer without', () => {
    // 1. Set up: an hour’s print
    const hour = 60

    // 2. Do one thing: print it neatly, with props, the way that snaps, and with nothing settled
    const minutes = (['neat', 'fine', 'snapped', undefined] as const).map(result => minutesLaid(hour, result))

    // 3. Check: only the props take time
    expect(minutes).toEqual([60, 80, 60, 60])
  })
})

describe('a repair tied up with string', () => {
  it('still counts as mended, and opens whatever it opened', () => {
    // 1. Set up: the works door crank, printed the way that snaps, in your hands
    const save = saveWith({ asked: ['works-door-crank'], carrying: [{ part: 'works-door-crank', plastic: 'Nylon', mistake: 'snapped' }] })

    // 2. Do one thing: fit it
    const after = fit(village, save, 'works-door-crank', 0)

    // 3. Check: it is mended, the works are open, Tomasz pays, and it never gives way
    expect(isDone(village, after, 'works-door-crank')).toBe(true)
    expect(after.open).toContain('works')
    expect(after.cash - save.cash).toBe(find(village, 'works-door-crank').pays)
    expect(after.cracks).toEqual([])
  })
})
