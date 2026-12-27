import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDayLeft, bigDaySoFar, hangsAtHome, isThere, lanternGame, rooms, scenes, village, whoIsIn } from '../src'
import { checksFor } from '../src/rules/save-checks'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const { alongTheWay, EMPTY_PANE, howItShines, isLantern, lay, PICTURE_IDS, pictureOf, picturesFor, thicknessAt, walkersFor } = lanternGame

/** The first Saturday of October, once it is dark, and the same a year later. */
const [DAY, NEXT_YEAR] = [41, 41 + 84]
const villages = Array.from({ length: 60 }, (_, seed) => seed + 1)
const on = (changes: Partial<Save> = {}) => saveWith({ day: DAY, minute: 18 * 60, open: everywhere, hasTicket: true, seen: scenes.map(({ id }) => id), quests: questsOver, fitted: fitted(...village.parts.map(({ id }) => id)), ...changes })
const moon = pictureOf('moon')

describe('a pane of a lantern', () => {
  it('changes one square at a time, and is the same pane when there is nothing to change', () => {
    // 1. Set up: an empty one
    const pane = EMPTY_PANE

    // 2. Do one thing: make one square thick, the same one thick again, and one that is not there
    const thick = lay(pane, 42, 3)
    const [again, off] = [lay(thick, 42, 3), lay(thick, 100, 3)]

    // 3. Check: only that one is thick, and the others were no change at all
    expect(thicknessAt(thick, 42)).toBe(3)
    expect([...thick].filter(square => square !== '0')).toHaveLength(1)
    expect(again).toBe(thick)
    expect(off).toBe(thick)
  })

  it('glows with a picture on it, is bright with nothing on it, and is dark with no way out for the light', () => {
    // 1. Set up: every picture in the folder, an empty one, one with a dot on it, and one that is thick all over
    const drawn = PICTURE_IDS.map(pictureOf)

    // 2. Do one thing: light them
    const shines = [...drawn, EMPTY_PANE, lay(EMPTY_PANE, 5, 3), '3'.repeat(100)].map(howItShines)

    // 3. Check: all of Wren’s can be walked behind and seen, and the others are what you would think
    expect(new Set(shines.slice(0, drawn.length))).toEqual(new Set(['glowed']))
    expect(shines.slice(drawn.length)).toEqual(['bright', 'bright', 'dark'])
    expect(drawn.every(isLantern)).toBe(true)
  })
})

describe('the Lantern Walk', () => {
  it('has twelve pictures in the folder, and not the same twelve the next year', () => {
    // 1. Set up: sixty villages, this October and next
    const years = villages.map(seed => [DAY, NEXT_YEAR].map(day => picturesFor({ seed, day })) as [string[], string[]])

    // 2. Do one thing: see what is new the second time
    const fresh = years.map(([first, second]) => second.filter(id => !first.includes(id)).length)

    // 3. Check: twelve different ones each year, and something new nearly everywhere
    expect(years.flat().every(ids => new Set(ids).size === 12)).toBe(true)
    expect(fresh.filter(count => count > 0).length).toBeGreaterThan(55)
  })

  it('has eleven people behind you with a lantern each, and Tomasz only has the bottom half of his', () => {
    // 1. Set up: sixty villages
    const lines = villages.map(seed => walkersFor({ seed, day: DAY }))

    // 2. Do one thing: look at what they are carrying
    const tomasz = lines.map(line => line.find(({ who }) => who === 'Tomasz')!.lantern)

    // 3. Check: the same eleven, a proper pane each, and nothing at all on the top half of his
    expect(new Set(lines.map(line => line.length))).toEqual(new Set([11]))
    expect(lines.flat().every(({ lantern }) => isLantern(lantern))).toBe(true)
    expect(tomasz.every(lantern => lantern.startsWith('0'.repeat(50)) && lantern !== EMPTY_PANE)).toBe(true)
  })

  it('has something different said on the way from one year to the next', () => {
    // 1. Set up: sixty villages, two years
    const said = villages.map(seed => [DAY, NEXT_YEAR].map(day => JSON.stringify(alongTheWay({ seed, day }))))

    // 2. Do one thing: compare the two years
    const same = said.filter(([first, second]) => first === second)

    // 3. Check: hardly ever the very same walk
    expect(same.length).toBeLessThan(4)
  })

  it('keeps what you drew, whether you got to the harbour, wandered off, or the game was shut half way', () => {
    // 1. Set up: a moon on the pane, not lit yet
    const drawing = bigDaySoFar(on(), 'lantern-walk', { went: 'left', lantern: moon })

    // 2. Do one thing: walk down with it, or wander off
    const walked = bigDayDone(village, drawing, 'lantern-walk', { went: 'glowed', lantern: moon })
    const left = bigDayLeft(village, drawing, 'lantern-walk')

    // 3. Check: it is in the save all three times, and a save with it in is a good one
    expect([drawing, walked.save, left.save].map(({ lantern }) => lantern)).toEqual([moon, moon, moon])
    expect(checksFor(village).lantern(moon)).toBe(true)
    expect(checksFor(village).lantern('')).toBe(true)
    expect(checksFor(village).lantern('moon')).toBe(false)
  })

  it('ends on the quay with everybody round you, and where you are if you cannot get to the quay yet', () => {
    // 1. Set up: a village with the harbour open, and one with only the allotments
    const near = on({ open: ['home', 'street', 'allotments'], fitted: {} })

    // 2. Do one thing: finish the walk in each
    const [far, stayed] = [on(), near].map(save => bigDayDone(village, save, 'lantern-walk', { went: 'glowed', lantern: moon }))

    // 3. Check: one of them is at the rail with the other eleven, and the other is told all the same things without going anywhere
    expect(far!.to).toMatchObject({ room: 'harbour', facing: 'up' })
    expect(whoIsIn(village, far!.save, 'harbour').map(({ who }) => who)).toEqual(expect.arrayContaining(walkersFor(far!.save).map(({ who }) => who)))
    expect(stayed!.to).toBeUndefined()
    expect(stayed!.says).toEqual(far!.says)
    expect(whoIsIn(village, stayed!.save, 'allotments').map(({ who }) => who)).toContain('Wren')
  })

  it('hangs outside your house from the next morning, and there is nothing there if you never drew one', () => {
    // 1. Set up: the night of it, the morning after, next May, and somebody who never went
    const lantern = rooms.garden.things.find(({ id }) => id === 'your-lantern')!
    const saves = [on({ lantern: moon }), on({ day: DAY + 1, lantern: moon }), on({ day: 90, lantern: moon }), on({ day: DAY + 1 })]

    // 2. Do one thing: look by the front door
    const isOut = saves.map(save => isThere(save, lantern))

    // 3. Check: it is on the quay that night, and at home for good after that
    expect(isOut).toEqual([false, true, true, false])
    expect(saves.map(hangsAtHome)).toEqual(isOut)
  })
})
