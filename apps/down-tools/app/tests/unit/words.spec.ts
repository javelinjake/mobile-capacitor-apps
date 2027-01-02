import type { DigState } from '@ld/down-tools-core'
import { BALANCE, courseAt, courseCount, CREW_IDS, FINDS, KIT_IDS, newSave, PERK_IDS, PLACES, SHELF_IDS, SITES } from '@ld/down-tools-core'
import { describe, expect, it } from 'vitest'
import sheet from '@/assets/pictures.json'
import { duration, income, metres, money, price, times } from '@/lib/game/display'
import { STRATA, stratumAt } from '@/lib/scene/strata'
import { FIND_WORDS, SHELF_NAMES } from '@/lib/words/finds'
import { DAVE_BEATEN, DAVE_SAYS, DEPTH_FACTS, PLACE_WORDS, SITE_WORDS } from '@/lib/words/places'
import { CREW_WORDS, HURRY_NAMES, KIT_PICTURES, KIT_WORDS, PERK_WORDS, TOOL_NAMES } from '@/lib/words/work'

describe('words', () => {
  it('has a name, a line and a picture for everything there is', () => {
    const pictures = new Set(sheet.names)
    for (const { id, shelf } of FINDS) {
      expect(FIND_WORDS[id], id).toBeDefined()
      expect(SHELF_NAMES[shelf], shelf).toBeDefined()
      expect(pictures, id).toContain(`find_${id}`)
    }
    expect(Object.keys(FIND_WORDS)).toHaveLength(FINDS.length)
    expect(Object.keys(SHELF_NAMES).sort()).toEqual([...SHELF_IDS].sort())
    for (const id of CREW_IDS)
      expect(pictures, id).toContain(CREW_WORDS[id] && id)
    for (const id of KIT_IDS)
      expect(pictures, id).toContain(KIT_WORDS[id] && (KIT_PICTURES[id] ?? id))
    for (const id of PERK_IDS)
      expect(pictures, id).toContain(PERK_WORDS[id].picture)
    for (let n = 0; n < TOOL_NAMES.length; n++)
      expect(pictures).toContain(`tool${n}`)
    for (const { id } of PLACES)
      expect(PLACE_WORDS[id], id).toBeDefined()
    for (const { id } of SITES)
      expect(SITE_WORDS[id], id).toBeDefined()
    expect(HURRY_NAMES).toHaveLength(BALANCE.hurry.gears.length)
  })

  it('says something short enough to read while digging', () => {
    const lines = [...Object.values(FIND_WORDS).map(({ line }) => line), ...Object.values(PLACE_WORDS).map(({ line }) => line), ...DEPTH_FACTS.map(([, line]) => line)]
    for (const line of lines)
      expect(line.length, line).toBeLessThan(80)
    for (const line of [...DAVE_SAYS, ...DAVE_BEATEN, ...CREW_IDS.map(id => CREW_WORDS[id].hello)])
      expect(line.length, line).toBeLessThan(36)
  })

  it('has ground to name all the way down both holes', () => {
    for (const [index, site] of SITES.entries()) {
      const { dig } = newSave(BALANCE, 0)
      for (let course = 0; course < courseCount({ ...dig, site: index }, BALANCE); course++)
        expect(stratumAt(site.id, course).name).not.toBe('')
    }
    expect(STRATA.garden.length).toBeGreaterThan(20)
    // A fact is never further down than the hole goes.
    for (const [metresDown] of DEPTH_FACTS)
      expect(courseAt(BALANCE, metresDown)).toBeLessThan(600)
  })
})

describe('figures', () => {
  it('writes money in pence, in pounds, and then in three figures', () => {
    expect(money(0)).toBe('0p')
    expect(money(0.159)).toBe('15p')
    expect(money(3.159)).toBe('£3.15')
    expect(money(1234)).toBe('£1.23k')
    expect(money(4.5e21)).toBe('£4.50ab')
  })

  it('never shows a price as less than it is', () => {
    expect(price(0.151)).toBe('16p')
    expect(price(0.999)).toBe('£1.00')
    expect(price(3.151)).toBe('£3.16')
    expect(price(12.2)).toBe('£13')
    expect(price(1231)).toBe('£1.24k')
  })

  it('writes depths, multipliers and time', () => {
    expect([metres(0.34), metres(45.9), metres(1234), metres(45_670), metres(12_742_000)]).toEqual(['0.3 m', '45 m', '1.23 km', '45.7 km', '12,742 km'])
    expect([times(1.5), times(2)]).toEqual(['×1.5', '×2'])
    expect([duration(minutes(1)), duration(minutes(60)), duration(minutes(150))]).toEqual(['1 minute', '1 hour', '2 hours and 30 minutes'])
  })

  it('counts the hurry bar in what is coming in', () => {
    const { dig } = newSave(BALANCE, 0)
    const hurried: DigState = { ...dig, hurry: BALANCE.hurry.full }
    expect(income(hurried)).toBeCloseTo(income(dig) * BALANCE.hurry.gears.at(-1)!.speed)
  })
})

function minutes(count: number) {
  return count * 60_000
}
