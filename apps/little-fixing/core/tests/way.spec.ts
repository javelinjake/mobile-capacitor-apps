import type { Lay } from '../src/bench/way'
import { describe, expect, it } from 'vitest'
import { LAYS, litLays, lying, minutesLaid, rightLay, waySkill } from '../src/bench/way'
import { everyPart, find, isDone } from '../src/rules/items'
import { fit, pickUp } from '../src/rules/jobs'
import { jobMinutes, runPrinters, startPrint } from '../src/rules/printing'
import { village } from '../src/rules/village'
import { atTheBench, playing } from './bench-start'
import { plenty, saveWith } from './save-with'

const laid = (id: string, lay: Lay) => waySkill.result(playing(waySkill.move, waySkill.begin(atTheBench(id)), [{ do: 'lay', lay }, { do: 'settle' }]))
/** As the plan has it: the way to lay each of the seven repairs, the two for side quests, Hilda’s hook at Much Rattling, Osk’s bracket at Nether Creak, two for your own house, five at Great Wobbling, where most things are for hanging on to, and two on the quay for The Other Light. */
const RIGHT: Record<string, Lay> = {
  'claw-finger': 'flat',
  'ghost-train-jaw': 'side',
  'candyfloss-guard': 'flat',
  'helter-skelter-hooks': 'side',
  'stall-pegs': 'flat',
  'signal-lever-cap': 'standing',
  'works-door-crank': 'side',
  'owl-box-front': 'flat',
  'sledge-runner': 'flat',
  'shop-sign-hook': 'flat',
  'window-box-brackets': 'flat',
  'cat-flap-hinge': 'side',
  'fog-horn-reed': 'flat',
  'mooring-ring': 'flat',
  'ferry-bell-bracket': 'side',
  'coat-hooks': 'side',
  'handrail-joints': 'standing',
  'telescope-clamp': 'standing',
  'cable-car-strap': 'flat',
  'stilt-braces': 'side',
  'puppet-hook': 'flat',
  'sundial-hand': 'side',
  'gnome-rod': 'side',
  'boat-cleat': 'flat',
  'swing-link': 'flat',
  'chime-hook': 'flat',
}

describe('which way up', () => {
  it('has one way that is neat, one that is fine and one that snaps, for everything that goes one way up', () => {
    // 1. Set up: every part in the game with a way up, less the lens gear, which has one for its fifth piece
    const repairs = everyPart(village).filter(part => part.way && !part.pieces).map(({ id }) => id)

    // 2. Do one thing: print each of them all three ways
    const results = repairs.map(id => LAYS.map(lay => laid(id, lay)).sort())

    // 3. Check: it is the twenty in the plan and the six from away, one of each every time, and the neat one is the plan’s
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
    const start = waySkill.begin(atTheBench('stall-pegs'))

    // 2. Do one thing: bend one every time
    const after = playing(waySkill.move, start, LAYS.flatMap(lay => [{ do: 'lay', lay } as const, { do: 'bend' } as const]))

    // 3. Check: it remembers which you have bent, one of them snaps, and nothing is settled by trying
    expect(after.bent).toEqual(['flat', 'side', 'standing'])
    expect(after.bent.map(lay => lying(after.way, lay).holds)).toEqual([true, true, false])
    expect(waySkill.result(after)).toBeNull()
  })

  it('does nothing until it has been put down, and nothing once it is printed', () => {
    // 1. Set up: one still in your hand, and one that is done
    const inHand = waySkill.begin(atTheBench('claw-finger'))
    const printed = playing(waySkill.move, inHand, [{ do: 'lay', lay: 'side' }, { do: 'settle' }])

    // 2. Do one thing: bend and print the first, and turn the second over
    const after = [waySkill.move(inHand, { do: 'bend' }), waySkill.move(inHand, { do: 'settle' }), waySkill.move(printed, { do: 'lay', lay: 'flat' })]

    // 3. Check: the very same thing comes back
    expect(after[0]).toBe(inHand)
    expect(after[1]).toBe(inHand)
    expect(after[2]).toBe(printed)
  })

  it('is the very same thing when you put it down how it was, or bend one you have bent', () => {
    // 1. Set up: a claw finger on its side, and bent
    const start = playing(waySkill.move, waySkill.begin(atTheBench('claw-finger')), [{ do: 'lay', lay: 'side' }, { do: 'bend' }])

    // 2. Do one thing: put it down on its side again, and bend it again
    const after = [waySkill.move(start, { do: 'lay', lay: 'side' }), waySkill.move(start, { do: 'bend' })]

    // 3. Check: nothing new, and it is not down as bent twice
    expect(after.every(state => state === start)).toBe(true)
    expect(start.bent).toEqual(['side'])
  })

  it('lights the right one the first time, and the two that hold once you have a feel for it', () => {
    // 1. Set up: the works door crank, which snaps standing up and goes on its side
    const facts = find(village, 'works-door-crank').way!

    // 2. Do one thing: look at what is lit, from never having met this to having done it for months
    const lit = (['new', 'learning', 'hint', 'usual'] as const).map(knack => litLays(facts, knack))

    // 3. Check: the answer, nothing, and then only the one that snaps is left out
    expect(rightLay(facts)).toBe('side')
    expect(lit).toEqual([['side'], [], ['flat', 'side'], ['flat', 'side']])
  })

  it('takes a third longer with props, and no longer without', () => {
    // 1. Set up: an hour’s print
    const hour = 60

    // 2. Do one thing: print it neatly, with props, the way that snaps, and with nothing settled
    const minutes = (['neat', 'fine', 'snapped', undefined] as const).map(result => minutesLaid(hour, result))

    // 3. Check: only the props take time
    expect(minutes).toEqual([60, 80, 60, 60])
  })

  it('is what the printer goes by from the moment the print starts, and only for the next one', () => {
    // 1. Set up: two signal lever caps to print, the first settled so that it needs props, and one that is neat
    const { minutes, plastic } = find(village, 'signal-lever-cap')
    const [props, neat] = (['fine', 'neat'] as const).map(way => ({ ...saveWith({ asked: ['signal-lever-cap'], measured: ['signal-lever-cap'], spools: plenty }), settled: { 'signal-lever-cap': { way } } }))

    // 2. Do one thing: start both, and see what the page would say about another
    const [withProps, without] = [props!, neat!].map(save => startPrint(village, save, 'printer-1', 'signal-lever-cap', plastic))

    // 3. Check: a third longer with props, on the clock and in what is left, and nothing of it hangs about for the print after
    expect(withProps!.printers[0]!.job).toMatchObject({ takes: Math.ceil(minutes * 1.33), left: Math.ceil(minutes * 1.33) })
    expect(without!.printers[0]!.job).toMatchObject({ takes: minutes, left: minutes })
    expect(jobMinutes(village, props!, props!.printers[0]!, 'signal-lever-cap')).toBe(Math.ceil(minutes * 1.33))
    expect(jobMinutes(village, withProps!, withProps!.printers[0]!, 'signal-lever-cap')).toBe(minutes)
  })
})

describe('a print that stood on props', () => {
  it('has them until you pick it up, and never when it was laid so that it needed none', () => {
    // 1. Set up: two signal lever caps settled, one laid on its side over nothing and one the right way
    const { plastic } = find(village, 'signal-lever-cap')
    const saves = (['fine', 'neat'] as const).map(way => ({ ...saveWith({ asked: ['signal-lever-cap'], measured: ['signal-lever-cap'], spools: plenty }), settled: { 'signal-lever-cap': { way } } }))

    // 2. Do one thing: print both, and pick them up
    const printed = saves.map(save => runPrinters(village, startPrint(village, save, 'printer-1', 'signal-lever-cap', plastic), 24 * 60))
    const inHand = printed.map(save => pickUp(save, 'signal-lever-cap'))

    // 3. Check: it lies on the shelf with its props on, and they are off before it gets as far as your backpack
    expect(printed.map(({ shelf }) => shelf[0]!.hasProps)).toEqual([true, undefined])
    expect(inHand.map(({ carrying }) => 'hasProps' in carrying[0]!)).toEqual([false, false])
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
