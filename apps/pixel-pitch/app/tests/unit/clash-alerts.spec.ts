import type { ClashEntrant, ClashRecord, ClashStatus } from '@ld/pixel-pitch-core'
import { advanceClash, clashFullTime, clashKey, clashView, crewMoment, crewWeek, DEFAULT_CONFIG, evenSnapshot } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { ALERT_SCREEN, clashPlans } from '@/features/game/lib/notification-plans'

const config = DEFAULT_CONFIG
const WEEK = crewWeek(Date.UTC(2026, 10, 30, 12), config)
const at = (weekday: number, hour: number) => crewMoment(WEEK, weekday, hour, config)

const entrant = (id: string, rating: number): ClashEntrant => ({ id, clubName: `${id} Town`, joinedAt: 0, leftAt: null, lineupAt: () => evenSnapshot('1-2-1', rating) })
const home = [entrant('me', 80), entrant('mate', 75)]
const away = [entrant('them', 78), entrant('other', 70)]
const start: ClashRecord = { key: clashKey(WEEK, '1', 'close', '2'), week: WEEK, step: 'close', kind: 'crew', pairedAt: at(0, 0) - 1, days: {}, goes: { home: {}, away: {} } }

function status(now: number, claimed = false, goes: ClashRecord['goes'] = { home: {}, away: {} }): ClashStatus {
  const record = { ...advanceClash(start, home, away, now, config), goes }
  const crew = (id: string, name: string) => ({ id, name, crest: 0, kitPrimary: '#000', kitSecondary: '#fff' })
  return { asOf: now, previous: null, waiting: null, current: clashView({ record, side: 'home', us: crew('1', 'Us Crew'), them: crew('2', 'Them Crew'), home, away, selfIds: ['me'], activeId: 'me', claimed, now, config }) }
}

describe('the Crew Clash alerts', () => {
  it('says who the player meets at each reveal still to come, and reminds them on an arcade day', () => {
    const plans = clashPlans(status(at(2, 9)), at(2, 9))
    const reveals = plans.filter(plan => plan.id >= 20 && plan.id <= 25)
    // Wednesday to Saturday are still to come; today's draw is made, so it names the opponent.
    expect(reveals.map(plan => plan.at)).toEqual([2, 3, 4, 5].map(weekday => at(weekday, 18)))
    expect(reveals[0].title).toBe('Line-ups are out: you play them Town')
    expect(reveals[1].title).toBe('Crew Clash: line-ups are out')
    expect(plans.filter(plan => plan.id >= 32).map(plan => plan.at)).toEqual([at(2, 12), at(5, 12)])
    expect(plans.find(plan => plan.id === 29)!.at).toBe(clashFullTime(WEEK, config) + 2 * 60_000)
    expect(plans.every(plan => plan.type === 'clash' && ALERT_SCREEN[plan.type])).toBe(true)
  })

  it('drops the arcade reminder once the go is played, and nudges about a chest at full time', () => {
    const played = clashPlans(status(at(2, 9), false, { home: { 2: { me: { score: 10, max: 20 } } }, away: {} }), at(2, 9))
    expect(played.filter(plan => plan.id >= 32).map(plan => plan.at)).toEqual([at(5, 12)])
    const end = clashFullTime(WEEK, config) + 60_000
    expect(clashPlans(status(end), end).map(plan => plan.id)).toEqual([30])
    expect(clashPlans(status(end, true), end)).toEqual([])
  })
})
