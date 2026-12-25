import { describe, expect, it } from 'vitest'
import { fit } from '../src/rules/jobs'
import { keepShells, shells, shellsEarned } from '../src/rules/shells'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

/** Five jobs that want TPU, and four of them. */
const FIVE = village.parts.filter(({ plastic }) => plastic === 'TPU').slice(0, 5).map(({ id }) => id)
const FOUR = FIVE.slice(0, 4)

describe('the handheld’s shells', () => {
  it('start with sand, and nothing else', () => {
    // 1. Set up: the first morning
    const save = saveWith()

    // 2. Do one thing: look at what you can wear
    const yours = shellsEarned(save)

    // 3. Check: sand, though nothing has been fitted in PLA
    expect(yours).toEqual(['sand'])
  })

  it('give you coral with the fifth thing in TPU, and not the fourth', () => {
    // 1. Set up: four things fitted in TPU, and the fifth in your hands
    const save = saveWith({ fitted: fitted(...FOUR), asked: [FIVE[4]!], carrying: [{ part: FIVE[4]!, plastic: 'TPU' }] })

    // 2. Do one thing: fit it
    const after = fit(village, save, FIVE[4]!, 0)

    // 3. Check: four of five before, and yours after, with no other shell along with it
    expect(shells(save)[2]).toEqual({ id: 'coral', plastic: 'TPU', fitted: 4, isYours: false })
    expect(shells(after)[2]).toEqual({ id: 'coral', plastic: 'TPU', fitted: 5, isYours: true })
    expect(shellsEarned(after)).toEqual(['sand', 'coral'])
  })

  it('count what a thing was printed in, whether or not it was the right plastic', () => {
    // 1. Set up: four things that wanted TPU, and a gate handle that did not
    const save = saveWith({ fitted: { ...fitted(...FOUR), 'gate-handle': { day: 1, plastic: 'TPU', pieces: 1 } } })

    // 2. Do one thing: look at what you can wear
    const yours = shellsEarned(save)

    // 3. Check: five things in TPU are five things in TPU
    expect(yours).toEqual(['sand', 'coral'])
  })

  it('are yours for good, even when one of the five cracks and is mended in something else', () => {
    // 1. Set up: five in TPU, one of them the wrong plastic, and the shell written down
    const kept = keepShells(saveWith({ fitted: { ...fitted(...FOUR), 'gate-handle': { day: 1, plastic: 'TPU', pieces: 1 } } }))

    // 2. Do one thing: mend the wrong one in the right plastic
    const after = fit(village, { ...kept, asked: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic: 'ASA' }] }, 'gate-handle', 0)

    // 3. Check: only four are left in TPU, and coral is still yours
    expect(shells(after)[2]).toEqual({ id: 'coral', plastic: 'TPU', fitted: 4, isYours: true })
  })

  it('leave the save alone when there is nothing new to write down', () => {
    // 1. Set up: somebody with coral, already written down
    const save = keepShells(saveWith({ fitted: fitted(...FIVE) }))

    // 2. Do one thing: write it down again
    const after = keepShells(save)

    // 3. Check: the very same save
    expect(after).toBe(save)
  })
})
