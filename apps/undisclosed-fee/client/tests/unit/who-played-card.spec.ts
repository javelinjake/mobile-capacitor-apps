import type { TableResponse, TableRow } from '@ld/undisclosed-fee-core'
import { describe, expect, it } from 'vitest'
import { closesIn, whoPlayedCard, whoPlayedText } from '../../src/lib/share/who-played-card'

const HOUR = 3_600_000

function row(name: string, rank: number | null, isMe = false): TableRow {
  return { userId: name.toLowerCase(), name, isMe, rank, spend: rank === null ? null : 90, panicBuys: 0, played: rank !== null, canNudge: false }
}

function table(rows: TableRow[], now = 1_000_000): Pick<TableResponse, 'now' | 'closesAt' | 'league' | 'rows'> {
  return { now, closesAt: now + 6 * HOUR + 12 * 60_000, rows, league: { id: '1', name: 'Web Boys', members: rows.length, played: 0, myRank: null, isAdmin: false, inviteCode: 'web-boys-5838' } }
}

describe('the who has played card', () => {
  it('counts down on the server\'s clock, whatever the phone says', () => {
    // The table's own `now` is used, so a device (or playtest) clock days out makes no difference.
    expect(whoPlayedCard(table([row('Rich', 1)])).closesIn).toBe('Window shuts in 6h 12m')
    expect(closesIn(5_000, 5_000)).toBeUndefined()
    expect(closesIn(60_000 * 59, 0)).toBe('Window shuts in 59m')
  })

  it('names who has played without marking the sharer', () => {
    const card = whoPlayedCard(table([row('Rich', 1), row('Jake', 2, true), row('Adam', null), row('Tom', null)]))
    expect(card.played).toEqual(['Rich', 'Jake'])
    expect(card.waiting).toEqual(['Adam', 'Tom'])
  })

  it('says who leads, with no spend, once someone has played', () => {
    expect(whoPlayedCard(table([row('Rich', 1), row('Jake', 2)])).leader).toBe('Rich leads')
    expect(whoPlayedCard(table([row('Rich', 1), row('Jake', 1), row('Tom', null)])).leader).toBe('Rich and Jake lead')
    expect(whoPlayedCard(table([row('Adam', null)])).leader).toBeUndefined()
    const text = whoPlayedText(whoPlayedCard(table([row('Rich', 1), row('Tom', null)])))
    expect(text).toContain('Rich leads.')
    expect(text).not.toMatch(/£/)
  })

  it('ends with the invite link, said to be the way in', () => {
    const card = whoPlayedCard(table([row('Rich', 1), row('Tom', null)]), 'https://undisclosedfee.app/join/web-boys-5838')
    expect(whoPlayedText(card).endsWith('Not in yet? Join here: https://undisclosedfee.app/join/web-boys-5838')).toBe(true)
    // With no link there is nothing to join with, and nothing is said.
    expect(whoPlayedText(whoPlayedCard(table([row('Rich', 1)])))).not.toContain('Join')
  })
})
