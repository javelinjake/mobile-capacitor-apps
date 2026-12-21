import type { PairingCrew } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { arcadeDayTotal, clashChest, clashScore, crewMoment, DEFAULT_CONFIG, drawDuels, houseCrew, markName, pairCrews, playDuel, snapshotScore, superChest, superComputer, superQualifies, superResult, superSchedule } from '../src'

const config = DEFAULT_CONFIG
const WEEK = 2970

/** Crews with seeded sizes and strengths, as real ones might be. */
function crews(count: number, seed = 'crews'): PairingCrew[] {
  const rng = createRng(seed)
  return Array.from({ length: count }, (_, index) => ({ id: `crew-${index}`, members: rng.int(3, 20), strength: 60 + rng.next() * 35 }))
}

describe('pairing the crews', () => {
  it('gives a lone crew a house crew, and two close crews each other', () => {
    expect(pairCrews([{ id: 'a', members: 10, strength: 80 }], WEEK, config)).toEqual([{ crew: 'a', step: 'house', opponent: null }])
    expect(pairCrews([{ id: 'a', members: 10, strength: 80 }, { id: 'b', members: 12, strength: 82 }], WEEK, config)).toEqual([
      { crew: 'a', step: 'close', opponent: 'b' },
      { crew: 'b', step: 'close', opponent: 'a' },
    ])
  })

  it('widens the band before giving up, then plays the odd one out against a ghost', () => {
    const three = pairCrews([{ id: 'a', members: 10, strength: 80 }, { id: 'b', members: 15, strength: 88 }, { id: 'c', members: 11, strength: 81 }], WEEK, config)
    expect(three.find(entry => entry.crew === 'a')).toMatchObject({ step: 'close', opponent: 'c' })
    expect(three.find(entry => entry.crew === 'b')).toMatchObject({ step: 'ghost' })
    const apart = pairCrews([{ id: 'a', members: 10, strength: 80 }, { id: 'b', members: 14, strength: 87 }], WEEK, config)
    expect(apart.map(entry => entry.step)).toEqual(['wide', 'wide'])
  })

  it('pairs 1 to 50 crews, every real pair both ways, the same for the same week', () => {
    for (const count of [1, 2, 7, 10, 50]) {
      const field = crews(count, `field-${count}`)
      const pairs = pairCrews(field, WEEK, config)
      expect(pairs).toHaveLength(count)
      expect(pairCrews(field, WEEK, config)).toEqual(pairs)
      for (const pair of pairs) {
        expect(['close', 'wide', 'ghost', 'house']).toContain(pair.step)
        if (pair.step === 'close' || pair.step === 'wide')
          expect(pairs.find(other => other.crew === pair.opponent)?.opponent).toBe(pair.crew)
        if (pair.step === 'ghost')
          expect(pair.opponent).not.toBe(pair.crew)
      }
    }
  })

  it('mixes the pairs up from week to week', () => {
    const field = crews(30, 'mix')
    const one = pairCrews(field, WEEK, config).map(pair => pair.opponent)
    const two = pairCrews(field, WEEK + 1, config).map(pair => pair.opponent)
    expect(one).not.toEqual(two)
  })

  it('sits out a crew under the minimum, and falls back to the Super Computer when no other opponent is allowed', () => {
    const small = pairCrews([{ id: 'tiny', members: 2, strength: 80 }, { id: 'a', members: 10, strength: 80 }], WEEK, config)
    expect(small[0]).toEqual({ crew: 'tiny', step: 'too-small', opponent: null })
    const strict = { ...config, crews: { ...config.crews, pairing: { ...config.crews.pairing, ghostCrews: false, houseCrews: false } } }
    expect(pairCrews([{ id: 'a', members: 10, strength: 80 }], WEEK, strict)[0].step).toBe('super')
  })
})

describe('house crews', () => {
  const opponent = { id: 'harbour', members: 14, strength: 82.5 }
  const house = houseCrew(opponent, WEEK, config)

  it('match the crew they play: as many members, each rated within the spread of its strength', () => {
    expect(house.members).toHaveLength(14)
    for (const member of house.members) {
      expect(Math.abs(member.lineupScore - opponent.strength)).toBeLessThanOrEqual(config.crews.pairing.houseSpread + 0.05)
      expect(snapshotScore(member.lineup, config)).toBeCloseTo(member.lineupScore, 6)
    }
    const average = house.members.reduce((sum, member) => sum + member.lineupScore, 0) / house.members.length
    expect(Math.abs(average - opponent.strength)).toBeLessThan(config.crews.pairing.houseSpread)
  })

  it('are the same for the same crew and week, and new the next week', () => {
    expect(houseCrew(opponent, WEEK, config)).toEqual(house)
    expect(houseCrew(opponent, WEEK + 1, config).name === house.name && houseCrew(opponent, WEEK + 1, config).members[0].lineupScore === house.members[0].lineupScore).toBe(false)
  })
})

describe('duels', () => {
  const side = (prefix: string, count: number, top = 95) => Array.from({ length: count }, (_, index) => ({ id: `${prefix}${index}`, lineupScore: top - index * 1.5 }))

  it('give everyone in equal crews one opponent of a similar rank, a little different each day', () => {
    const home = side('h', 8)
    const away = side('a', 8, 94)
    const days = [0, 1, 2].map(day => drawDuels(home, away, day))
    for (const draw of days) {
      expect(new Set(draw.map(duel => duel.home)).size).toBe(8)
      expect(new Set(draw.map(duel => duel.away)).size).toBe(8)
      for (const duel of draw)
        expect(Math.abs(Number(duel.home.slice(1)) - Number(duel.away.slice(1)))).toBeLessThanOrEqual(1)
    }
    expect(days[0]).not.toEqual(days[1])
    expect(days[1]).not.toEqual(days[2])
  })

  it('give every member of the bigger crew a duel, the smaller crew playing some twice', () => {
    const draw = drawDuels(side('h', 6), side('a', 15), 0)
    expect(draw).toHaveLength(15)
    expect(new Set(draw.map(duel => duel.away)).size).toBe(15)
    const games = new Map<string, number>()
    for (const duel of draw)
      games.set(duel.home, (games.get(duel.home) ?? 0) + 1)
    expect(Math.max(...games.values())).toBeLessThanOrEqual(Math.ceil(15 / 6))
  })

  it('are matches between two snapshots, the same for the same seed', () => {
    const house = houseCrew({ id: 'x', members: 2, strength: 85 }, WEEK, config)
    const a = playDuel(house.members[0].lineup, house.members[1].lineup, 'duel-1', config)
    expect(playDuel(house.members[0].lineup, house.members[1].lineup, 'duel-1', config)).toEqual(a)
    expect(['win', 'draw', 'loss']).toContain(a.result)
  })
})

describe('the Clash score', () => {
  it('is points per duel times the days played, so a small crew can beat a big one', () => {
    const won = (wins: number, draws: number, losses: number) => [
      ...Array.from({ length: wins }, () => ({ result: 'win' as const })),
      ...Array.from({ length: draws }, () => ({ result: 'draw' as const })),
      ...Array.from({ length: losses }, () => ({ result: 'loss' as const })),
    ]
    const small = clashScore(won(8, 2, 2), 1, 0, config)
    const big = clashScore(won(12, 4, 4), 1, 0, config)
    expect(small).toBeCloseTo((8 * 3 + 2) / 12, 2)
    expect(small).toBeGreaterThan(big)
    expect(clashScore(won(1, 0, 0), 6, 1, config)).toBe(3 * 6 + config.crews.clash.arcadePoints)
  })

  it('counts each crew\'s best ten on arcade days', () => {
    expect(arcadeDayTotal([5, 9, 1, 30, 12, 7, 7, 3, 8, 2, 4, 6], config)).toBe(30 + 12 + 9 + 8 + 7 + 7 + 6 + 5 + 4 + 3)
  })

  it('pays a chest by the crew\'s result, less against a house crew, and more for each duel won', () => {
    const real = clashChest('win', 'close', 0, config)
    const house = clashChest('win', 'house', 0, config)
    expect(real).toEqual(config.crews.chests.clashWin)
    expect(house.find(reward => reward.kind === 'coins')!.amount).toBe(Math.round(config.crews.chests.clashWin[0].amount * config.crews.chests.houseShare))
    expect(house.find(reward => reward.kind === 'packs')).toEqual(config.crews.chests.clashWin.find(reward => reward.kind === 'packs'))
    expect(clashChest('loss', 'close', 4, config).at(-1)).toEqual({ kind: 'coins', amount: config.crews.chests.perDuelWin[0].amount * 4 })
  })
})

describe('the Super Computer', () => {
  it('asks more at every Mark: rating, entry and target', () => {
    const one = superComputer(1, WEEK, config)
    const three = superComputer(3, WEEK, config)
    expect(markName(3)).toBe('Mk III')
    expect(three.rating).toBe(one.rating + 2 * config.crews.super.ratingStep)
    expect(three.entry).toBe(one.entry + 2 * config.crews.super.entryStep)
    expect(three.target).toBe(Math.round(config.crews.super.firstTarget * (1 + config.crews.super.targetGrowth) ** 2))
    expect(snapshotScore(one.lineup, config)).toBeCloseTo(one.rating, 6)
  })

  it('plays one style a week for every crew', () => {
    expect(superComputer(1, WEEK, config).style).toEqual(superComputer(4, WEEK, config).style)
    const styles = new Set(Array.from({ length: 20 }, (_, week) => superComputer(1, WEEK + week, config).style.id))
    expect(styles.size).toBeGreaterThan(1)
  })

  it('lets a member play who reaches the entry rating and joined before Friday', () => {
    const sc = superComputer(1, WEEK, config)
    const friday = superSchedule(WEEK, config).joinedBy
    expect(superQualifies(sc.entry, friday - 1, sc, config)).toBe(true)
    expect(superQualifies(sc.entry - 0.1, friday - 1, sc, config)).toBe(false)
    expect(superQualifies(sc.entry, friday, sc, config)).toBe(false)
    expect(friday).toBe(crewMoment(WEEK, 4, 0, config))
  })

  it('is beaten when goals, wins and arcade goes reach the target, and pays more at each Mark', () => {
    const sc = superComputer(1, WEEK, config)
    const entry = { goalsFor: 3, result: 'win' as const, arcadeShare: 0.5 }
    const each = 3 * sc.style.goalPoints + sc.style.winPoints + Math.round(0.5 * config.crews.super.arcadePoints)
    const needed = Math.ceil(sc.target / each)
    expect(superResult(Array.from({ length: needed }, () => entry), sc, config)).toEqual({ points: needed * each, beaten: true })
    expect(superResult(Array.from({ length: needed - 1 }, () => entry), sc, config).beaten).toBe(false)
    const coins = (mark: number) => superChest(mark, config).find(reward => reward.kind === 'coins')!.amount
    expect(coins(3)).toBeGreaterThan(coins(1))
  })
})
