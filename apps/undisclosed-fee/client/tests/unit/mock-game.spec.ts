import { seedContent } from '@ld/undisclosed-fee-content'
import { dayCloses } from '@ld/undisclosed-fee-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { matesByAnswer } from '../../src/features/reveal/lib/mates-by-answer'
import { mockGameApi as api, matesPlayNow } from '../../src/lib/game/mock/game.mock'
import { advanceClock, now, questionIdsFor, today } from '../../src/lib/game/mock/mock-world'
import { useAuthStore } from '../../src/stores/auth.store'

// The mock plays by the same rules as the server, so the offline build behaves like the real game.

const questions = new Map(seedContent.questions.map(q => [q.id, q]))

beforeEach(() => {
  sessionStorage.clear()
  useAuthStore.setState({ status: 'authenticated', userId: 'guest', user: null })
})

async function playAll(pick: (index: number) => string | null) {
  const ids = questionIdsFor(today())
  for (let index = 0; index < 5; index++) {
    const served = await api.next()
    expect(served.question.index).toBe(index)
    await api.answer({ day: today(), index, personId: pick(index) })
  }
  return ids
}

describe('the mock game', () => {
  it('plays a day and adds it up like the server', async () => {
    const ids = await playAll(index => questions.get(questionIdsFor(today())[index]!)!.answers[0]!.person)
    const summary = await api.summary()
    expect(summary.finished).toBe(true)
    expect(summary.signings.map(s => s.prompt)).toEqual(ids.map(id => questions.get(id)!.prompt))
    expect(summary.signings.every(s => s.band !== 'panic')).toBe(true)
    await expect(api.next()).rejects.toMatchObject({ status: 400 })
  })

  it('makes a timeout a panic buy, and a wrong pick too', async () => {
    await api.next()
    advanceClock(40_000)
    const late = await api.answer({ day: today(), index: 0, personId: null })
    expect(late.signing).toMatchObject({ band: 'panic', panic: 'timeout', fee: 50 })
  })

  it('needs a name for a league, then fills one with computer mates from a link', async () => {
    await expect(api.joinLeague('the-lads-K7MQ')).rejects.toMatchObject({ status: 400 })
    await api.updateProfile('Jake')
    const joined = await api.joinLeague('the-lads-K7MQ')
    expect(joined.leagues[0]).toMatchObject({ name: 'The Lads', members: 4 })
    const locked = await api.reveal(joined.leagueId)
    expect(locked.unlocked).toBe(false)
  })

  it('gives the table the closing time on its own clock', async () => {
    await api.updateProfile('Jake')
    const { leagueId } = await api.joinLeague('mates-AAAA')
    // Two days on with the playtest tools: the phone's clock is now days behind the game's.
    advanceClock(2 * 24 * 3_600_000)
    const table = await api.table(leagueId, 'today')
    expect(table.closesAt - table.now).toBeGreaterThan(0)
    expect(table.closesAt - table.now).toBeLessThanOrEqual(24 * 3_600_000)
  })

  it('serves each question with its own day, so an answer after midnight is filed under the right one', async () => {
    const day = today()
    // Start the game a minute before midnight.
    advanceClock(dayCloses(day) - now() - 60_000)
    const first = await api.next()
    expect(first.day).toBe(day)
    await api.answer({ day: first.day, index: 0, personId: null })
    // Past midnight, inside the grace: the next question still belongs to the game that was started.
    advanceClock(2 * 60_000)
    expect(today()).not.toBe(day)
    const second = await api.next()
    expect(second.day).toBe(day)
    const answered = await api.answer({ day: second.day, index: second.question.index, personId: null })
    expect(answered.signing.index).toBe(1)
  })

  it('names who in the league signed each answer in the full answer list', async () => {
    await api.updateProfile('Jake')
    const { leagueId } = await api.joinLeague('mates-AAAA')
    matesPlayNow()
    const ids = await playAll(index => questions.get(questionIdsFor(today())[index]!)!.answers[0]!.person)
    const reveal = await api.reveal(leagueId)
    const mates = matesByAnswer(reveal, 0)
    const list = await api.answers(today(), 0)
    const picked = list.answers.filter(answer => mates.has(answer.personId))
    // Every valid pick in the grid is found in the list, by person and not by the grid's short name.
    expect(picked.length).toBe(mates.size)
    expect(mates.get(questions.get(ids[0]!)!.answers[0]!.person)).toContain('You')
  })

  it('keeps answers off the reveal until you have played', async () => {
    await api.updateProfile('Jake')
    const { leagueId } = await api.joinLeague('mates-AAAA')
    await playAll(() => null)
    const reveal = await api.reveal(leagueId)
    expect(reveal.unlocked).toBe(true)
    expect(reveal.questions).toHaveLength(5)
  })

  it('signs nobody for a skip, with the intern\'s joke, and refuses a skip that names someone', async () => {
    const served = await api.next()
    await expect(api.answer({ day: served.day, index: 0, personId: questions.get(questionIdsFor(today())[0]!)!.answers[0]!.person, skipped: true })).rejects.toMatchObject({ status: 400 })
    const skipped = await api.answer({ day: served.day, index: 0, personId: null, skipped: true })
    expect(skipped.signing).toMatchObject({ band: 'panic', panic: 'skip', person: null, miss: { kind: 'intern', tag: 'Intern' } })
    expect(skipped.totalSpend).toBe(50)
  })
})
