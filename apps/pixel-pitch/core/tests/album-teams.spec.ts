import { describe, expect, it } from 'vitest'
import { albumSets, DEFAULT_CONFIG, FOOTBALLERS, generateRivals, packPool, scoreLineup, teamName, toFielded, withTeams } from '../src'

const config = DEFAULT_CONFIG

describe('album teams', () => {
  const teamed = withTeams(FOOTBALLERS, config)

  it('puts every player in packs in the album team they are dealt into, the same every time', () => {
    const sets = albumSets(FOOTBALLERS, config)
    const byId = new Map(teamed.map(player => [player.id, player]))
    for (const set of sets) {
      for (const id of set.playerIds)
        expect(byId.get(id)?.team).toBe(set.id)
    }
    expect(withTeams(FOOTBALLERS, config)).toBe(teamed)
    expect(withTeams([...FOOTBALLERS], config).map(player => player.team)).toEqual(teamed.map(player => player.team))
  })

  it('gives a player retired from packs no team', () => {
    const retired = withTeams(FOOTBALLERS, config).filter(player => !packPool(FOOTBALLERS, config).some(active => active.id === player.id))
    for (const player of retired)
      expect(player.team).toBeUndefined()
  })

  it('carries the team onto the fielded card, for chemistry', () => {
    const player = teamed.find(entry => entry.team)!
    expect(toFielded({ id: 'c1', playerId: player.id, stars: 1, trained: 0, copies: 0 }, player, config).team).toBe(player.team)
  })

  it('names a team from its id', () => {
    expect(teamName('solaria-2')).toBe('Solaria II')
    expect(teamName('internationals-1')).toBe('Internationals I')
    for (const set of albumSets(FOOTBALLERS, config))
      expect(teamName(set.id)).toBe(set.name)
  })

  it('links team-mates in a line-up: two from one album team earn more than two from the nation alone', () => {
    const set = albumSets(FOOTBALLERS, config).find(entry => entry.nation >= 0)!
    const [a, b] = set.playerIds.map(id => teamed.find(player => player.id === id)!)
    const other = teamed.find(player => player.nation === a.nation && player.team !== a.team)!
    const field = (player: typeof a) => ({ ...toFielded({ id: player.id, playerId: player.id, stars: 1, trained: 0, copies: 0 }, player, config), position: 'MID' as const })
    const mates = scoreLineup('1-2-1', [null, field(a), field(b), null, null], config)
    const nation = scoreLineup('1-2-1', [null, field(a), field(other), null, null], config)
    expect(mates.pips).toBe(4)
    expect(nation.pips).toBe(2)
  })
})

describe('rivals', () => {
  it('have no chemistry on top of their rating: their five are from five places', () => {
    for (const tier of [1, 3, 5, 8]) {
      for (const rival of generateRivals(tier, config)) {
        const even = scoreLineup(rival.formation, rival.roles.map((role, index) => ({ position: role, rating: rival.rating, nation: index })), config)
        expect(rival.att).toBeCloseTo(even.att, 9)
        expect(even.chemistry).toBe(0)
      }
    }
  })
})
