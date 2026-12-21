import { seedContent } from '@ld/undisclosed-fee-content'
import { addDays } from '@ld/utils/date/local-time'
import { beforeEach, describe, expect, it } from 'vitest'
import { mockGameApi as api } from '../../src/lib/game/mock/game.mock'
import { advanceClock, load, questionIdsFor, today } from '../../src/lib/game/mock/mock-world'
import { mockStorage } from '../../src/lib/platform/mock-storage'
import { useAuthStore } from '../../src/stores/auth.store'

// Past days in the mock: a closed day played late changes nothing that counts, the same as on the server.

const questions = new Map(seedContent.questions.map(q => [q.id, q]))
const DAY = 24 * 3_600_000
const cheapest = (day: string, index: number) => questions.get(questionIdsFor(day)[index]!)!.answers[0]!.person

beforeEach(() => {
  sessionStorage.clear()
  useAuthStore.setState({ status: 'authenticated', userId: 'guest', user: null })
})

async function playToday() {
  for (let index = 0; index < 5; index++) {
    await api.next()
    await api.answer({ day: today(), index, personId: cheapest(today(), index) })
  }
}

async function playPast(day: string, upTo = 5) {
  for (let index = 0; index < upTo; index++) {
    const served = await api.pastNext(day)
    expect(served).toMatchObject({ day, question: { index } })
    await api.pastAnswer({ day, index, personId: cheapest(day, index) })
  }
}

describe('past days in the mock', () => {
  it('loads a save from before past days existed', async () => {
    const key = 'uf-mock-world:guest'
    mockStorage().setItem(key, JSON.stringify({ name: 'Jake', usualPlayMinute: null, plays: {}, leagues: [], reactions: {}, nudges: [], reports: [], matesNow: [], nextId: 1 }))
    expect(load().pastPlays).toEqual({})
    expect((await api.pastDays()).days.length).toBeGreaterThan(0)
    expect((await api.profile()).name).toBe('Jake')
  })

  it('lists the days before today, but never the one with today\'s five', async () => {
    const list = await api.pastDays()
    // The seed's five matchdays come round every five days: the day five back has today's questions.
    expect(list.days.map(entry => entry.day)).toEqual([1, 2, 3, 4].map(back => addDays(today(), -back)))
    expect(list.days.every(entry => entry.status === 'open' && entry.totalSpend === null)).toBe(true)
    await expect(api.pastNext(addDays(today(), -5))).rejects.toMatchObject({ status: 400 })
  })

  it('plays a missed day late and changes no table, profile or real game', async () => {
    await api.updateProfile('Jake')
    const { leagueId } = await api.joinLeague('the-lads-K7MQ')
    await playToday()
    // Two days on: yesterday was missed.
    advanceClock(2 * DAY)
    const missed = addDays(today(), -1)
    const before = { week: (await api.table(leagueId, 'week')).rows, profile: await api.profile(), plays: structuredClone(load().plays), usual: load().usualPlayMinute }

    await playPast(missed)
    const summary = await api.pastSummary(missed)
    expect(summary).toMatchObject({ day: missed, finished: true, panicBuys: 0 })
    expect(summary.signings).toHaveLength(5)

    expect((await api.table(leagueId, 'week')).rows).toEqual(before.week)
    expect(await api.profile()).toEqual(before.profile)
    expect(load().plays).toEqual(before.plays)
    expect(load().usualPlayMinute).toBe(before.usual)
    // The mates' answers to that day still show her as yet to play it.
    const reveal = await api.reveal(leagueId, missed)
    expect(reveal.members.find(member => member.isMe)).toMatchObject({ finished: false, totalSpend: null })

    const entry = (await api.pastDays()).days.find(day => day.day === missed)
    expect(entry).toEqual({ day: missed, status: 'past-played', totalSpend: summary.totalSpend })
    await expect(api.pastNext(missed)).rejects.toMatchObject({ status: 400 })
  })

  it('refuses today and a day really played, and shows that day as played', async () => {
    await playToday()
    const played = today()
    await expect(api.pastNext(played)).rejects.toMatchObject({ status: 400 })
    advanceClock(DAY)
    await expect(api.pastNext(today())).rejects.toMatchObject({ status: 400 })
    await expect(api.pastNext(played)).rejects.toMatchObject({ status: 400 })
    await expect(api.pastNext('2020-02-30')).rejects.toMatchObject({ status: 400 })
    expect((await api.pastDays()).days.find(day => day.day === played)).toMatchObject({ status: 'played' })
  })

  it('keeps a past day\'s answers shut until its five are done, then marks the pick without counting it', async () => {
    const day = addDays(today(), -1)
    await playPast(day, 2)
    expect((await api.pastDays()).days.find(entry => entry.day === day)?.status).toBe('started')
    await expect(api.answers(day, 0)).rejects.toMatchObject({ status: 403 })
    for (let index = 2; index < 5; index++) {
      await api.pastNext(day)
      await api.pastAnswer({ day, index, personId: cheapest(day, index) })
    }
    const answers = await api.answers(day, 0)
    const mine = answers.answers.find(answer => answer.mine)
    expect(mine?.personId).toBe(cheapest(day, 0))
    // Counted among the real players of that day only: the mates, never the late game.
    const mates = await api.answers(day, 0)
    expect(mates.answers.reduce((sum, answer) => sum + answer.pickedToday, 0)).toBeLessThanOrEqual(5)
  })

  it('times out a question left open, and picks the game up where it was', async () => {
    const day = addDays(today(), -2)
    await api.pastNext(day)
    advanceClock(60_000)
    const next = await api.pastNext(day)
    expect(next.question.index).toBe(1)
    const summary = await api.pastSummary(day)
    expect(summary.signings[0]).toMatchObject({ band: 'panic', panic: 'timeout' })
    expect(summary.finished).toBe(false)
  })
})
