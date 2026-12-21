import { cupTieKey, DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { gameApi } from '@/features/game/api/game.mock'
import { useAuthStore } from '@/stores/auth.store'

const HOUR = 60 * 60 * 1000
const newClub = { name: 'Harbour Town', crest: 5, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' }

describe('the mock game api\'s match reports', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useAuthStore.setState({ userId: `user-${Math.random()}` })
  })

  it('saves the debut and every match a catch-up plays, newest first, as the api does', async () => {
    await gameApi.createClub(newClub)
    expect((await gameApi.readReport('debut')).report).toMatchObject({ id: 'debut', competition: 'debut', revision: 1, ours: { name: newClub.name } })
    window.__pixelPitchClock!.advance(10 * HOUR)
    const synced = (await gameApi.sync())!
    const page = await gameApi.readReports('league', 1)
    expect(page.reports.map(entry => entry.id)).toEqual(synced.fixtures.map(fixture => `league:${fixture.no}`).reverse())
    expect(page.hasMore).toBe(false)
    expect((await gameApi.readReports('all', 1)).reports.at(-1)!.id).toBe('debut')
    const { report } = await gameApi.readReport(page.reports[0].id)
    expect(report.moments.filter(moment => moment.play).every(moment => moment.replay)).toBe(true)
  })

  it('saves a cup tie\'s report as it is played', async () => {
    await gameApi.createClub(newClub)
    window.__pixelPitchClock!.advance(HOUR)
    const run = (await gameApi.sync())!.club.state.cups.run!
    const played = await gameApi.playCupTie()
    const { report } = await gameApi.readReport(cupTieKey(run, 1))
    expect(report).toMatchObject({ competition: 'cup', score: [played.outcome.goalsFor, played.outcome.goalsAgainst], advanced: played.tie ? played.tie.result === 'win' : null })
    expect((await gameApi.readReports('cups', 1)).reports.map(entry => entry.id)).toEqual([report.id])
  })

  it('keeps only the newest reports, and refuses one no longer kept', async () => {
    await gameApi.createClub(newClub)
    for (let day = 0; day < 9; day++) {
      window.__pixelPitchClock!.advance(24 * HOUR)
      await gameApi.sync()
    }
    const all = []
    for (let page = 1; ; page++) {
      const found = await gameApi.readReports('all', page)
      all.push(...found.reports)
      if (!found.hasMore)
        break
    }
    expect(all).toHaveLength(DEFAULT_CONFIG.matchday.history.keep)
    await expect(gameApi.readReport('debut')).rejects.toThrow('no longer kept')
  })
  it('pins a favourite up to the limit, keeps it past the rolling history, and unpins it', async () => {
    await gameApi.createClub(newClub)
    window.__pixelPitchClock!.advance(10 * HOUR)
    await gameApi.sync()
    const ids = (await gameApi.readReports('all', 1)).reports.map(entry => entry.id)
    const limit = DEFAULT_CONFIG.matchday.history.favourites
    expect(await gameApi.setFavourite('debut', true)).toEqual({ id: 'debut', favourite: true, favourites: 1, limit })
    expect(await gameApi.setFavourite('debut', true)).toMatchObject({ favourites: 1 })
    for (const id of ids.filter(id => id !== 'debut').slice(0, limit - 1))
      await gameApi.setFavourite(id, true)
    const spare = ids.find(id => !(ids.filter(other => other !== 'debut').slice(0, limit - 1)).includes(id) && id !== 'debut')
    if (spare)
      await expect(gameApi.setFavourite(spare, true)).rejects.toThrow('Unpin one first')
    expect((await gameApi.readReports('favourites', 1)).reports.map(entry => entry.id)).toContain('debut')
    await expect(gameApi.setFavourite('league:9999', true)).rejects.toThrow('no longer kept')

    // The debut, pinned, outlives the rolling history; unpinned, it goes the next time the history is trimmed.
    for (let day = 0; day < 9; day++) {
      window.__pixelPitchClock!.advance(24 * HOUR)
      await gameApi.sync()
    }
    expect((await gameApi.readReport('debut')).favourite).toBe(true)
    expect(await gameApi.setFavourite('debut', false)).toMatchObject({ favourite: false })
  })
})
