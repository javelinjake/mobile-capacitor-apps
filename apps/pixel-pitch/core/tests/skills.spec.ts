import type { Fielded, FieldedSkill, OwnedCard, SkillId } from '../src'
import { describe, expect, it } from 'vitest'
import { activeSkills, autoPick, cardSkill, DEFAULT_CONFIG, describeSkill, FOOTBALLERS, matchExpectation, nextStarGain, packPool, playConfig, playedValue, scoreLineup, sideOf, SKILL_IDS, skillLevel, skillOf, snapshotKey, snapshotSide, stadiumPile, toFielded } from '../src'

const config = DEFAULT_CONFIG
const at = (position: Fielded['position'], rating: number, skill?: FieldedSkill, nation = 0): Fielded => ({ position, rating, nation, ...(skill ? { skill } : {}) })
const plain: Fielded[] = [at('DEF', 80, undefined, 0), at('DEF', 80, undefined, 1), at('MID', 80, undefined, 2), at('FWD', 80, undefined, 3), at('FWD', 80, undefined, 4)]
/** The 2-2 line-up of five 80s from five nations, with `skill` on the player in `slot`. */
const withSkill = (id: SkillId, level: number, slot = 2, list = plain) => list.map((player, index) => (index === slot ? { ...player, skill: { id, level } } : player))
const score = (players: Fielded[], options = {}) => scoreLineup('2-2', players, config, 0, options)

describe('who has which skill', () => {
  it('gives every Star and Legend a hand-picked skill their position can have', () => {
    const top = packPool(FOOTBALLERS, config).filter(player => player.rarity === 'star' || player.rarity === 'legend')
    expect(top.length).toBeGreaterThan(20)
    for (const player of top) {
      const id = config.skills.byPlayer[player.id]
      expect(id, player.name).toBeDefined()
      expect(config.skills.defs[id].positions.some(position => position === player.position || position === 'any'), `${player.name} ${id}`).toBe(true)
    }
  })

  it('draws everyone else one from their position and the any-position skills, always the same', () => {
    for (const player of FOOTBALLERS.filter(entry => entry.rarity === 'grassroots').slice(0, 40)) {
      const id = skillOf(player, config)
      expect(skillOf(player, config)).toBe(id)
      expect(config.skills.defs[id].positions.some(position => position === player.position || position === 'any')).toBe(true)
    }
    // Pinned: a change to the draw would change players' skills in live saves.
    expect(skillOf(FOOTBALLERS[0], config)).toMatchInlineSnapshot(`"bigGame"`)
  })

  it('unlocks at 3 stars and levels up at 4 and 5', () => {
    expect([1, 2, 3, 4, 5].map(stars => skillLevel(stars, config))).toEqual([0, 0, 1, 2, 3])
    const legend = FOOTBALLERS.find(player => player.id === 'p197')!
    expect(cardSkill({ stars: 2 }, legend, config)).toBeUndefined()
    expect(cardSkill({ stars: 4 }, legend, config)).toEqual({ id: 'playmaker', level: 2 })
    expect(toFielded({ id: 'c', playerId: 'p197', stars: 3, trained: 0, copies: 0 }, legend, config).skill).toEqual({ id: 'playmaker', level: 1 })
    expect(toFielded({ id: 'c', playerId: 'p197', stars: 1, trained: 0, copies: 0 }, legend, config)).not.toHaveProperty('skill')
  })

  it('says what the next star gives, even at a 99 rating', () => {
    const legend = FOOTBALLERS.find(player => player.id === 'p197')!
    const at99: OwnedCard = { id: 'c', playerId: 'p197', stars: 2, trained: 0, copies: 0 }
    expect(nextStarGain(at99, legend, config)).toEqual({ rating: 0, skill: { id: 'playmaker', from: 0, to: 1 } })
    expect(nextStarGain({ ...at99, stars: 5 }, legend, config)).toBeNull()
    expect(describeSkill('shotStopper', 2, config)).toBe('Rivals expect 5% fewer goals')
    expect(describeSkill('playmaker', 3, config)).toBe('+2 chemistry for the team')
  })
})

describe('what each skill does in a line-up', () => {
  const base = score(plain)

  it('counts one skill once, at the best level', () => {
    const twice = withSkill('captain', 1, 0, withSkill('captain', 3, 1))
    expect(activeSkills(twice, config)).toEqual([{ id: 'captain', level: 3, value: 0.03, slot: 1 }])
    expect(score(twice).exact).toBeCloseTo(base.exact * 1.03, 9)
  })

  it('captain lifts the whole line-up; Big game only in a cup or crew game', () => {
    expect(score(withSkill('captain', 2)).exact).toBeCloseTo(base.exact * 1.02, 9)
    expect(score(withSkill('bigGame', 1)).exact).toBeCloseTo(base.exact, 9)
    expect(score(withSkill('bigGame', 1), { big: true }).exact).toBeCloseTo(base.exact * 1.03, 9)
  })

  it('engine lifts its own slot; Sweeper and Overlap add to attack only', () => {
    const engine = score(withSkill('engine', 3))
    expect(engine.slots[2].score).toBeCloseTo(base.slots[2].score * 1.06, 9)
    const overlap = score(withSkill('overlap', 1, 0))
    expect(overlap.att).toBeGreaterThan(base.att)
    expect(overlap.def).toBeCloseTo(base.def, 9)
    expect(overlap.exact).toBeCloseTo(base.exact, 9)
  })

  it('playmaker adds chemistry pips past the usual cap', () => {
    expect(score(withSkill('playmaker', 3)).pips).toBe(base.pips + 2)
  })

  it('poacher, Shot stopper and Wall change the goals expected, for the odds and the match alike', () => {
    expect(score(withSkill('poacher', 3)).xgFor).toBeCloseTo(1.08, 9)
    const keeperLine = [at('GK', 80, { id: 'shotStopper', level: 1 }, 0), at('DEF', 80, { id: 'wall', level: 1 }, 1), at('MID', 80, undefined, 2), at('FWD', 80, undefined, 3), at('FWD', 80, undefined, 4)]
    const defended = scoreLineup('1-2-1', keeperLine, config)
    expect(defended.xgAgainst).toBeCloseTo(0.97 * 0.98, 9)
    const them = { formation: '2-2' as const, att: 80, def: 80 }
    const ours = matchExpectation(sideOf('1-2-1', defended), them, config)
    const without = matchExpectation(sideOf('1-2-1', scoreLineup('1-2-1', keeperLine.map(({ skill: _, ...player }) => player), config)), them, config)
    expect(ours.against).toBeCloseTo(without.against * 0.97 * 0.98, 9)
  })

  it('reaches crew games through the line-up snapshot', () => {
    const snapshot = { formation: '2-2' as const, players: withSkill('bigGame', 3), names: [null, null, null, null, null], bonus: 0 }
    expect(snapshotSide(snapshot, config, { big: true }).att).toBeCloseTo(snapshotSide(snapshot, config).att * 1.08, 9)
  })

  it('leaves a snapshot with no skill as it was, so no club gets a new snapshot for nothing', () => {
    const snapshot = { formation: '2-2' as const, players: plain, names: [null, null, null, null, null], bonus: 0 }
    expect(snapshotKey(snapshot)).not.toContain('skill')
  })
})

describe('auto pick and skills', () => {
  it('takes two different skills over the same one twice, at equal ratings', () => {
    const pool = [
      { id: 'gk', position: 'GK' as const, rating: 80, nation: 0 },
      { id: 'd1', position: 'DEF' as const, rating: 80, nation: 1 },
      { id: 'm1', position: 'MID' as const, rating: 80, nation: 2, skill: { id: 'captain' as const, level: 3 } },
      { id: 'm2', position: 'MID' as const, rating: 80, nation: 3, skill: { id: 'captain' as const, level: 3 } },
      { id: 'm3', position: 'MID' as const, rating: 80, nation: 4, skill: { id: 'engine' as const, level: 3 } },
      { id: 'f1', position: 'FWD' as const, rating: 80, nation: 5 },
    ]
    const ids = autoPick('1-2-1', pool, config).ids
    expect(ids).toContain('m3')
    expect(ids.filter(id => id === 'm1' || id === 'm2')).toHaveLength(1)
  })
})

describe('skills of the side that played', () => {
  const state = (skills: FieldedSkill[]) => ({ played: { fixtureNo: 3, skills } })

  it('count only from the line-up that played the last league match', () => {
    expect(playedValue({ played: null }, 'arcadeAce', config)).toBe(0)
    expect(playedValue(state([{ id: 'arcadeAce', level: 2 }]), 'arcadeAce', config)).toBe(0.2)
  })

  it('crowd favourite adds to the stadium\'s pile', () => {
    const idle = { shelfPacks: 0, shelfClockAt: 0, stadiumCollectedAt: 0, stadiumLevel: 1, stands: [0, 0, 0, 0], trayCollectedAt: 0, gemsGrantedForDay: 0, gems: 0, hasPass: false, passSeason: -1 }
    const league = { tier: 1, points: 0, fixtureNo: 0, nextKickoffAt: 0, warmupBonus: 0 }
    const now = 2 * 3_600_000
    const without = stadiumPile({ idle, league, played: null }, config, now)
    expect(stadiumPile({ idle, league, ...state([{ id: 'crowdFavourite', level: 3 }]) }, config, now)).toBe(Math.floor(without * 1.15))
  })

  it('clinical makes a Big Chance easier for the ticket it is stamped on', () => {
    const easy = playConfig(config, { kind: 'chance', tier: 1, boost: 0.2 })
    const normal = playConfig(config, { kind: 'chance', tier: 1 })
    expect(easy.minigames.pens.reachX).toBeCloseTo(normal.minigames.pens.reachX * 0.8, 9)
    expect(easy.minigames.keeper.hitRadius).toBeCloseTo(normal.minigames.keeper.hitRadius * 1.2, 9)
    expect(easy.minigames.kick.ok).toBeCloseTo(normal.minigames.kick.ok * 1.2, 9)
  })

  it('every skill has a definition with three levels', () => {
    for (const id of SKILL_IDS)
      expect(config.skills.defs[id].values).toHaveLength(3)
  })
})

describe('the catch-up', () => {
  it('records the skills of the side that played the last league match', async () => {
    const { foundClub, syncClub } = await import('../src')
    const players = (id: string) => FOOTBALLERS.find(player => player.id === id)
    const T0 = Date.UTC(2026, 10, 8, 12)
    const club = foundClub({ clubId: 'skills', now: T0, config, catalogue: FOOTBALLERS, players })
    const starter = club.state.lineup.find(id => id !== null)!
    const cards = club.cards.map(card => (card.id === starter ? { ...card, stars: 4 } : card))
    const synced = syncClub({ state: club.state, cards, players, clubId: 'skills', config, now: T0 + 3 * 3_600_000 })
    expect(synced.fixtures.length).toBeGreaterThan(0)
    const card = cards.find(entry => entry.id === starter)!
    expect(synced.state.played).toEqual({ fixtureNo: synced.fixtures.at(-1)!.no, skills: [{ id: skillOf(players(card.playerId)!, config), level: 2 }] })
  })
})
