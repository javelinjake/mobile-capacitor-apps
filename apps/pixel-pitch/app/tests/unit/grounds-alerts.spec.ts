import type { ClubState } from '@ld/pixel-pitch-core'
import { crewWeekStart, DEFAULT_CONFIG, gauntletTheme, gauntletWeek } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { ALERT_SCREEN, combineGroundsAlerts, groundsPlans } from '@/features/game/lib/notification-plans'
import { NOTIFICATION_TYPES } from '@/hooks/use-notification-settings'

const config = { ...DEFAULT_CONFIG, gauntlet: { ...DEFAULT_CONFIG.gauntlet, enabled: true } }
const NOW = Date.UTC(2026, 11, 15, 12)
const HOUR = 3_600_000

function club(grounds: Partial<ClubState['grounds']>, tier = 1): Pick<ClubState, 'grounds' | 'league'> {
  return { grounds: { levels: {}, build: null, training: [], academy: { picks: 0, nextAt: 0 }, ...grounds }, league: { tier } as ClubState['league'] }
}

describe('the grounds and Gauntlet alerts', () => {
  it('says when the build under way finishes, naming it, and not once it has', () => {
    const building = config.grounds.buildings[0]!
    const plans = groundsPlans(club({ build: { kind: 'ground', id: building.id, level: 2, readyAt: NOW + 3 * HOUR } }), config, NOW)
    expect(plans.find(plan => plan.id === 16)).toMatchObject({ type: 'build', at: NOW + 3 * HOUR, title: `${building.name} is finished` })
    expect(groundsPlans(club({ build: { kind: 'ground', id: building.id, level: 2, readyAt: NOW - 1 } }), config, NOW).some(plan => plan.id === 16)).toBe(false)
  })

  it('says when the next training session ends, as one alert for every session ending then', () => {
    const training = [{ cardId: 'a', readyAt: NOW + 2 * HOUR }, { cardId: 'b', readyAt: NOW + 2 * HOUR }, { cardId: 'c', readyAt: NOW + 5 * HOUR }, { cardId: 'd', readyAt: NOW - HOUR }]
    expect(groundsPlans(club({ training }), config, NOW).find(plan => plan.id === 17)).toMatchObject({ type: 'training', at: NOW + 2 * HOUR, title: '2 training sessions finished' })
  })

  it('announces next week\'s Gauntlet theme at midday on its first day, once the club plays it', () => {
    const open = groundsPlans(club({}, config.gauntlet.openTier), config, NOW).find(plan => plan.id === 18)
    const week = gauntletWeek(NOW, config) + 1
    expect(open).toMatchObject({ type: 'gauntlet', at: crewWeekStart(week, config) + 12 * HOUR, title: `A new Gauntlet week: ${gauntletTheme(week, config).name}` })
    expect(open!.at).toBeGreaterThan(NOW)
    expect(groundsPlans(club({}, config.gauntlet.openTier - 1), config, NOW).some(plan => plan.id === 18)).toBe(false)
    expect(groundsPlans(club({}, config.gauntlet.openTier), { ...config, gauntlet: { ...config.gauntlet, enabled: false } }, NOW)).toEqual([])
  })

  it('opens a screen and has a switch in Settings for each', () => {
    const types = NOTIFICATION_TYPES.map(entry => entry.type as string)
    for (const type of ['build', 'training', 'gauntlet']) {
      expect(ALERT_SCREEN[type]).toBeTruthy()
      expect(types).toContain(type)
    }
  })
  it('makes a build and training finishing together one alert, when both are switched on', () => {
    const MIN = 60_000
    const build = { id: 16, type: 'build', at: 100 * MIN, title: 'Training Ground is finished', body: '' }
    const training = { id: 17, type: 'training', at: 110 * MIN, title: 'Training finished', body: '' }
    const both = ['build', 'training']
    expect(combineGroundsAlerts([build, training], both)).toEqual([{ ...build, at: 110 * MIN, title: 'Training Ground and training are finished', body: 'Open your grounds: collect the +1, and start the next build.' }])
    // Far apart, or one switched off: left as they are.
    expect(combineGroundsAlerts([build, { ...training, at: 130 * MIN }], both)).toHaveLength(2)
    expect(combineGroundsAlerts([build, training], ['training'])).toEqual([build, training])
  })
})
