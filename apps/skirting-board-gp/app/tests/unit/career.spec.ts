import type { EconomyState, Outcome, RoomId } from '@ld/skirting-board-gp-core'
import { DEFAULT_BALANCE as BALANCE, DEFAULT_CAREER as CAREER, decodeSave, newSave, PERK_KINDS, raceOutcome, rankPlans, ROOM_IDS, teamLevel } from '@ld/skirting-board-gp-core'
import { describe, expect, it } from 'vitest'
import { adviceFor, forecast, formatGap, formatRaceTime, makeupOf } from '@/lib/career/advice'
import { buildLabel, DECISION, perkWords, RACE_LABEL } from '@/lib/career/words'
import { atRoom } from '@/lib/game/playtest'

describe('the words of the season', () => {
  it('names every answer a room can ask for, and nothing else', () => {
    for (const room of ROOM_IDS) {
      expect(Object.keys(DECISION[room].options), room).toEqual(CAREER.options[room].map(option => option.id))
      expect(DECISION[room].title.length > 0, room).toBe(CAREER.options[room].length > 0)
    }
  })

  it('gives every race its own name', () => {
    expect(new Set(Object.values(RACE_LABEL)).size).toBe(CAREER.races.length)
  })

  it('writes each perk with the number the rules use', () => {
    const said = PERK_KINDS.map(kind => perkWords(BALANCE, kind).detail)
    expect(said).toContain('The turbo lasts 12 seconds')
    expect(said).toContain('Laps pay 50% more')
    expect(said).toContain('The team races for 48 hours while you are away')
    expect(said).toContain('Everything pays ×2')
  })

  it('says what building does: a verb for the bedroom, moving in for a room', () => {
    expect([buildLabel('flyover', 0), buildLabel('conservatory', 0), buildLabel('cup', 24)]).toEqual(['Build the flyover', 'Move in: Conservatory', 'Move in: Dining room'])
  })

  it('writes times and gaps', () => {
    expect([18_340, 64_200, 125_040].map(formatRaceTime)).toEqual(['18.34 s', '1:04.20', '2:05.04'])
    expect([2, 70, 1400].map(formatGap)).toEqual(['0.01 s', '0.07 s', '1.4 s'])
  })
})

describe('advice after a race', () => {
  const race = CAREER.races.find(each => each.id === 'kitchen-2')!
  const ranked = rankPlans(CAREER, race)
  const outcome = (rank: number, level: number, taps = 0): Outcome => raceOutcome(CAREER, race.id, ranked.at(rank)!.plan, level, taps)

  it('says nothing after a gold', () => {
    expect(outcome(0, race.level)).toMatchObject({ medal: 3 })
    expect(adviceFor(CAREER, outcome(0, race.level))).toBeNull()
  })

  it('names what the plan lost most on when the plan was the trouble', () => {
    expect(adviceFor(CAREER, outcome(-1, race.level))).toMatch(/^Another plan would be quicker: this one lost \d+\.\d s \w+/)
  })

  it('names the team when the plan was right and the parts were not there', () => {
    expect(adviceFor(CAREER, outcome(0, race.level - 20))).toMatch(/^Your team is 20 levels short/)
    expect(adviceFor(CAREER, outcome(0, race.level - 1))).toMatch(/1 level short|^null$/)
  })
})

describe('before a race', () => {
  it('breaks the lap into shares that add up, the biggest first', () => {
    for (const race of CAREER.races) {
      const parts = makeupOf(CAREER, race)
      const total = parts.reduce((sum, part) => sum + part.percent, 0)
      expect(total, race.id).toBeGreaterThanOrEqual(96)
      expect(total, race.id).toBeLessThanOrEqual(104)
      expect(parts.map(part => part.percent)).toEqual(parts.map(part => part.percent).sort((a, b) => b - a))
    }
  })

  it('counts the battery changes a plan needs', () => {
    const long = CAREER.races.find(race => race.id === 'garden-3')!
    const small = forecast(CAREER, long.id, { setup: 'speed', option: 'small-battery' }, long.level)
    const big = forecast(CAREER, long.id, { setup: 'range', option: 'big-battery' }, long.level)
    expect(small.stops).toBeGreaterThan(big.stops)
    expect(big.pushMs).toBeGreaterThan(0)
  })
})

describe('skipping to a room, for playtests', () => {
  it('leaves a save the game accepts, with a team ready for the first race', () => {
    for (const room of ROOM_IDS as readonly RoomId[]) {
      const save = newSave(BALANCE, 1)
      const economy: EconomyState = atRoom(save.economy, room)
      expect(decodeSave({ ...save, economy }, BALANCE).ok, room).toBe(true)
      const charged = { ...save.economy, turbo: { ...save.economy.turbo, charge: BALANCE.turbo.taps - 1 } }
      expect(decodeSave({ ...save, economy: atRoom(charged, room) }, BALANCE).ok, `${room}, turbo nearly full`).toBe(true)
      expect(teamLevel(economy), room).toBe(CAREER.races.find(race => race.id === `${room}-1`)!.level)
    }
  })
})
