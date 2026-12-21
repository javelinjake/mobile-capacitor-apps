import type { SuperMemberView, SuperView, SuperWeekView } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, superComputer, superSchedule } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { ALERT_SCREEN, superPlans } from '@/features/game/lib/notification-plans'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const WEEK = 2970
const { kickoffAt, settlesAt, joinedBy } = superSchedule(WEEK, DEFAULT_CONFIG)
const machine = superComputer(1, WEEK, DEFAULT_CONFIG)
const MONDAY = joinedBy - 3 * 24 * HOUR

const me = (over: Partial<SuperMemberView> = {}): SuperMemberView => ({ id: 'm1', clubName: 'Harbour Town', lineupScore: 97, self: true, in: true, short: 0, late: false, arcadeShare: null, ...over })

function week(over: Partial<SuperWeekView> = {}): SuperWeekView {
  return {
    week: WEEK,
    mark: 1,
    markName: 'Mk I',
    styleId: machine.style.id,
    styleLabel: machine.style.label,
    formation: machine.formation,
    rating: machine.rating,
    entry: machine.entry,
    target: machine.target,
    cabinet: machine.cabinet,
    kickoffAt,
    settlesAt,
    joinedBy,
    settled: false,
    members: [me()],
    lines: null,
    points: null,
    beaten: null,
    chest: [],
    myGo: null,
    canGo: true,
    claim: 'none',
    ...over,
  }
}

const view = (current: SuperWeekView, previous: SuperWeekView | null = null): SuperView => ({ current, previous })
const ids = (plans: ReturnType<typeof superPlans>) => plans.map(plan => plan.id)

describe('the Super Computer alerts', () => {
  it('reminds a member of their go on Friday, and tells them at kick-off and full time', () => {
    const plans = superPlans(view(week()), 'Harbour Crew', MONDAY)
    expect(ids(plans)).toEqual([10, 12, 13])
    expect(plans[0].at).toBe(joinedBy + 12 * HOUR)
    expect(plans[1]).toMatchObject({ at: kickoffAt - 30 * MINUTE, title: `MAINFRAME Mk I kicks off at ${new Date(kickoffAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` })
    expect(plans[1].body).toContain('You\'re in')
    expect(plans[2].at).toBe(settlesAt + MINUTE)
    expect(plans.every(plan => plan.type === 'super' && ALERT_SCREEN[plan.type])).toBe(true)
  })

  it('warns a member under the entry rating, and drops the go reminder once it is played', () => {
    const plans = superPlans(view(week({ canGo: false, myGo: { score: 12, max: 27 }, members: [me({ in: false, short: 2.25 })] })), 'Harbour Crew', MONDAY)
    expect(ids(plans)).toEqual([11, 12, 13])
    expect(plans[0]).toMatchObject({ at: joinedBy + 18 * HOUR, title: 'You\'re 2.3 short of the entry rating' })
    expect(plans[1].body).toContain(`entry rating of ${machine.entry}`)
  })

  it('says nothing about this week to a member who joined too late', () => {
    expect(superPlans(view(week({ canGo: false, members: [me({ late: true, in: false })] })), 'Harbour Crew', MONDAY)).toEqual([])
  })

  it('nudges about a chest still waiting, this week\'s or last week\'s', () => {
    const settled = week({ settled: true, beaten: true, points: 300, lines: [], claim: 'ready' })
    expect(ids(superPlans(view(settled), 'Harbour Crew', kickoffAt + HOUR))).toEqual([14])
    expect(superPlans(view(settled), 'Harbour Crew', kickoffAt + HOUR)[0].at).toBe(kickoffAt + 4 * HOUR)
    expect(ids(superPlans(view(week({ week: WEEK + 1 }), { ...settled }), 'Harbour Crew', MONDAY))).toContain(14)
    expect(ids(superPlans(view({ ...settled, claim: 'claimed' }), 'Harbour Crew', kickoffAt + HOUR))).toEqual([])
  })
})
