import type { MatchReport, ReportMoment } from '@ld/pixel-pitch-core'
import { FAMILY_IDS, REPLAY_FAMILIES, VARIATIONS } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { CLASH, clubKit, colourDistance, matchKits } from '@/features/game/replays/club-kit'
import { replaysOf, SCENE_FOR, sceneOf, shortName } from '@/features/game/replays/from-report'
import { BAR, LENGTH, mirror, moves, POST } from '@/features/game/replays/moves'
import { kits } from '@/features/game/replays/players'
import { sampleReport } from '@/features/game/replays/sample-report'
import { SEQUENCE_FAMILIES, sequenceFor } from '@/features/game/replays/sequences'

/** A sample match with each kind of chance in it, both sides attacking. */
function richReport(): MatchReport {
  for (let index = 0; index < 200; index++) {
    const report = sampleReport(`spec-${index}`)
    const chances = report.moments.filter(moment => moment.replay)
    const kinds = new Set(chances.map(moment => moment.kind))
    const sides = new Set(chances.map(moment => moment.replay!.attacking))
    if (kinds.size === 3 && sides.size === 2 && chances.some(moment => moment.replay!.mirrored))
      return report
  }
  throw new Error('No sample match with every kind of chance.')
}

describe('club strips in a replay', () => {
  it('draws a club\'s strip from its two colours, with lettering that reads on it', () => {
    const kit = clubKit('#e2483d', '#f4f4f4')
    expect(kit.colours[0]).toBe('#e2483d')
    expect(kit.colours[2]).toBe('#f4f4f4')
    expect(kit.badge).toBe('#e2483d')
    expect(kit.text).toBe('white')
    expect(clubKit('#f4f4f4', '#111111').text).toBe('#0b1028')
    expect(clubKit('not a colour', '#fff')).toBe(kits.Blue)
  })

  it('keeps two strips apart: the defenders change to their second colour, or a preset far away', () => {
    const red = clubKit('#e2483d', '#f4f4f4')
    const alsoRed = clubKit('#e0463b', '#1d2552')
    expect(colourDistance(red.colours[0], alsoRed.colours[0])).toBeLessThan(CLASH)
    const changed = matchKits(red, alsoRed, { primary: '#e0463b', secondary: '#1d2552' })
    expect(changed.home).toBe(red)
    expect(changed.away.colours[0]).toBe('#1d2552')
    const noSecond = matchKits(red, alsoRed, { primary: '#e0463b', secondary: '#e3493c' })
    expect(colourDistance(red.colours[0], noSecond.away.colours[0])).toBeGreaterThanOrEqual(CLASH)
    const apart = clubKit('#1b66ef', '#ffffff')
    expect(matchKits(red, apart)).toEqual({ home: red, away: apart })
  })
})

describe('a replay from a saved moment', () => {
  const report = richReport()

  it('plays the family\'s own sequence or its finish\'s scene, on the flank it was planned on, with the moment\'s own minute and words', () => {
    for (const { moment, scene } of replaysOf(report)) {
      const replay = moment.replay!
      const authored = sequenceFor(replay.family, replay.variation, replay.params) ?? moves.find(move => move.id === SCENE_FOR[replay.finish])!
      const placed = replay.mirrored ? mirror(authored) : authored
      expect(scene.move.id).toBe(authored.id)
      expect(scene.move.homeAttacks).toBe(true)
      expect(scene.move.runs.slice(0, 6)).toEqual(placed.runs)
      expect(scene.move.runs).toHaveLength(9)
      expect(scene.look.match?.squad).toHaveLength(10)
      expect(scene.move.target).toEqual(placed.target)
      expect(scene.move.minute).toBe(moment.minute)
      expect(scene.lines[0]).toBe(moment.setup)
      expect(scene.move.commentary).toHaveLength(4)
      expect(scene.move.commentary[3]).toBe(moment.outcome ?? moment.setup)
    }
  })

  it('dresses the attacking side as home, names both sides and shows the score as the moment begins', () => {
    for (const { moment, scene } of replaysOf(report)) {
      const ours = moment.replay!.attacking === 'for'
      const [attacking, defending] = ours ? [report.ours, report.theirs] : [report.theirs, report.ours]
      expect(scene.look.match!.names).toEqual([shortName(attacking.name), shortName(defending.name)])
      expect(scene.look.match!.home.colours[0]).toBe(attacking.kit!.primary)
      const after = ours ? moment.score : [moment.score[1], moment.score[0]]
      expect(scene.look.match!.score).toEqual([after[0] - (moment.kind === 'goal' ? 1 : 0), after[1]])
      const { cast, family } = moment.replay!
      const named = moment.kind === 'save' ? defending.players[cast.gk] : family === 'ownGoal' ? defending.players[cast.d] : attacking.players[cast.p]
      expect(named.name.endsWith(scene.move.player)).toBe(true)
    }
  })

  it('shows no replay for a moment without one, or planned by a newer app', () => {
    const kickOff = report.moments.find(moment => !moment.replay)!
    expect(sceneOf(report, kickOff)).toBeNull()
    const chance = report.moments.find(moment => moment.replay)!
    const newer: ReportMoment = { ...chance, replay: { ...chance.replay!, version: chance.replay!.version + 1 } }
    expect(sceneOf(report, newer)).toBeNull()
  })

  it('is the same every time for the same report', () => {
    expect(replaysOf(report)).toEqual(replaysOf(sampleReport(report.id.slice('lab:'.length))))
  })

  it('names a club in three letters', () => {
    expect(shortName('Harbour Town')).toBe('HAR')
    expect(shortName('FC Ember')).toBe('FC')
    expect(shortName('1874 Rovers')).toBe('ROV')
    expect(shortName('Ålesund')).toBe('ÅLE')
  })
})

describe('the replay library', () => {
  const CORNERS = [-1, 0, 1]
  const FINISHES = { goal: ['goal'], save: ['save', 'catch'], miss: ['post', 'bar', 'block', 'wide'] }

  it('authors three sequences for every one of the 27 families, each ending the way its family does', () => {
    expect([...SEQUENCE_FAMILIES].sort()).toEqual([...FAMILY_IDS].sort())
    for (const family of FAMILY_IDS) {
      const plays = VARIATIONS.map(variation => sequenceFor(family, variation)!)
      for (const move of plays)
        expect(FINISHES[REPLAY_FAMILIES[family].finish]).toContain(move.id)
      // Three different plays, not one mirrored or recoloured: each starts or ends somewhere else.
      const shapes = plays.map(move => JSON.stringify([move.runs[1][0], move.target.map(value => Math.round(value * 10))]))
      expect(new Set(shapes).size).toBe(3)
      expect(new Set(plays.map(move => move.label)).size).toBe(3)
    }
  })

  it('keeps every finish whatever the parameters: in the frame, wide or over, off the bar, at the blocker', () => {
    for (const family of SEQUENCE_FAMILIES) {
      for (const variation of VARIATIONS) {
        for (const pace of CORNERS) {
          for (const aim of CORNERS) {
            for (const height of CORNERS) {
              const move = sequenceFor(family, variation, { pace, aim, height, angle: aim })!
              const [x, y, z] = move.target
              expect(move.pass).toBeLessThanOrEqual(move.receive)
              expect(move.receive).toBeLessThanOrEqual(move.shoot)
              expect(move.impact).toBeLessThan(LENGTH)
              if (move.via)
                expect(move.via.at).toBeGreaterThan(move.pass)
              if (move.id === 'goal' || move.id === 'save' || move.id === 'catch') {
                expect(Math.abs(x)).toBeLessThan(POST)
                expect(z).toBeLessThan(BAR)
              }
              if (move.id === 'wide')
                expect(Math.abs(x) > POST || z > BAR).toBe(true)
              if (move.id === 'bar')
                expect(z).toBeCloseTo(BAR)
              // A blocked shot stops at the defender, short of the goal.
              if (move.id === 'block')
                expect(y).toBeGreaterThan(0.3)
              expect(move.runs).toHaveLength(6)
            }
          }
        }
      }
    }
  })

  it('draws the same play every time from the same descriptor', () => {
    const params = { pace: 0.3, aim: -0.6, height: 0.2, angle: 0.9 }
    expect(sequenceFor('curler', 'B', params)).toEqual(sequenceFor('curler', 'B', params))
  })
})
