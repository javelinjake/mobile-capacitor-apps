import { crewWeek, crewWeekStart, DEFAULT_CONFIG, perfectTaps, playConfig } from '@ld/pixel-pitch-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { crewApi } from '@/features/game/api/crew-api'
import { gameApi } from '@/features/game/api/game.mock'
import { useAuthStore } from '@/stores/auth.store'

const newClub = { name: 'Harbour Town', crest: 5, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' }

/** Moves the mock club to a league, as promotions would. */
function setTier(tier: number) {
  const key = Object.keys(sessionStorage).find(entry => entry.startsWith('pp-mock-club:'))!
  const saved = JSON.parse(sessionStorage.getItem(key)!)
  saved.club.state.league.tier = tier
  sessionStorage.setItem(key, JSON.stringify(saved))
}

describe('the mock crews', () => {
  beforeEach(async () => {
    sessionStorage.clear()
    useAuthStore.setState({ userId: `user-${Math.random()}`, user: { id: 'u', email: 'a@example.com', name: null, image: null, role: 'member', isAnonymous: false, emailVerified: true } as never })
    await gameApi.createClub(newClub)
  })

  it('stay closed until Park League 1, then fill the finder with computer crews close to the club', async () => {
    expect((await crewApi.status()).locked).toBe('league')
    await expect(crewApi.findMe()).rejects.toThrow('Park League 1')
    setTier(3)
    expect((await crewApi.status()).locked).toBeNull()
    const { crews, score } = await crewApi.find('')
    expect(crews.length).toBeGreaterThan(0)
    expect(crews.every(crew => crew.joinMode !== 'invite')).toBe(true)
    expect(Math.abs(crews[0].strength - score)).toBeLessThanOrEqual(Math.abs(crews.at(-1)!.strength - score))
  })

  it('put a player in a crew of computer crew-mates, once a week', async () => {
    setTier(4)
    const joined = await crewApi.findMe()
    expect(joined.crew!.role).toBe('member')
    expect(joined.crew!.members.filter(member => member.self)).toHaveLength(1)
    expect(joined.crew!.members.length).toBeGreaterThan(1)
    const left = await crewApi.leave()
    expect(left.crew).toBeNull()
    expect(left.joinFrom).not.toBeNull()
    await expect(crewApi.create({ name: 'Second Crew', motto: '', joinMode: 'open' })).rejects.toThrow('Monday')
    window.__pixelPitchClock!.advance(8 * 86_400_000)
    const made = await crewApi.create({ name: 'Harbour Crew', motto: 'Up the Harbour', joinMode: 'invite' })
    expect(made.crew).toMatchObject({ role: 'leader', crew: { name: 'Harbour Crew', joinMode: 'invite', members: 1 } })
    expect(made.crew!.crew.inviteCode).toMatch(/^[A-Z0-9]{6}$/)
  })

  it('answer a request a minute after it is made', async () => {
    setTier(4)
    const { crews } = await crewApi.find('')
    const asking = crews.find(crew => crew.joinMode === 'request')!
    expect((await crewApi.ask(asking.id)).asked.map(crew => crew.id)).toEqual([asking.id])
    expect((await crewApi.status()).crew).toBeNull()
    window.__pixelPitchClock!.advance(61_000)
    expect((await crewApi.status()).crew?.crew.id).toBe(asking.id)
  })
})

describe('the mock Super Computer', () => {
  beforeEach(async () => {
    sessionStorage.clear()
    useAuthStore.setState({ userId: `user-${Math.random()}`, user: { id: 'u', email: 'a@example.com', name: null, image: null, role: 'member', isAnonymous: false, emailVerified: true } as never })
    await gameApi.createClub(newClub)
    setTier(4)
    await crewApi.findMe()
    // To the coming Monday, midday, whatever today is.
    const now = Date.now() + window.__pixelPitchClock!.offset()
    window.__pixelPitchClock!.advance(crewWeekStart(crewWeek(now, DEFAULT_CONFIG) + 1, DEFAULT_CONFIG) + 12 * 3_600_000 - now)
  })

  it('plays a week: the go, then the game at kick-off with the computer crew-mates, and the next Mark', async () => {
    const before = await crewApi.superView()
    expect(before.current).toMatchObject({ mark: 1, settled: false, canGo: true, myGo: null })
    expect(before.current.members.filter(member => member.self)).toHaveLength(1)

    const started = await crewApi.startSuperGo()
    const ticket = started.club.state.ticket!
    expect(ticket.kind).toBe('super')
    // Recorded the moment it starts: a second start is the same go, on the same ticket.
    expect((await crewApi.superView()).current.myGo).toMatchObject({ open: true })
    expect((await crewApi.startSuperGo()).club.state.ticket).toEqual(ticket)
    window.__pixelPitchClock!.advance(40_000)
    const finished = await crewApi.finishSuperGo(perfectTaps(ticket.cabinet!, ticket.seed, playConfig(DEFAULT_CONFIG, ticket)))
    expect(finished).toMatchObject({ counted: true })
    expect((await crewApi.superView()).current.myGo).toEqual({ score: finished.score, max: finished.max })
    await expect(crewApi.startSuperGo()).rejects.toThrow('had your go')

    // Strong crew-mates, then kick-off.
    window.__pixelPitchPlaytest!.shiftCrewMates!(60)
    window.__pixelPitchPlaytest!.skipToSuper!()
    const after = await crewApi.superView()
    expect(after.current.settled).toBe(true)
    expect(after.current.lines!.filter(line => line.qualified).length).toBeGreaterThan(0)
    expect(after.current.beaten).toBe(true)
    // The club's starter squad is far under the entry rating: no chest for the player this time.
    expect(after.current.claim).toBe('none')
    await expect(crewApi.claimSuperChest(after.current.week)).rejects.toThrow('members who played')

    window.__pixelPitchClock!.advance(3 * 86_400_000)
    const next = await crewApi.superView()
    expect(next.current).toMatchObject({ week: after.current.week + 1, mark: 2, settled: false })
    expect(next.previous).toMatchObject({ week: after.current.week, beaten: true })
  })
})
