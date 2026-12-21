import { gameContent } from '@ld/roomsnug-content/games'
import { GAME_KINDS } from '@ld/roomsnug-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GAME_INFO } from '@/config/games'
import { DRAWN_ITEMS } from '@/features/boot/boot-items'
import { DRAWN_EVIDENCE } from '@/features/claim/EvidencePicture'
import { DRAWN_ITEMS as DRAWN_LOST } from '@/features/lost/lost-items'
import { DRAWN_DISHES } from '@/features/roastie/DishPicture'
import { closeRoom, createRoom, enterRoom, joinRoom, sendToRoom } from '@/lib/room/client'
import { useRoomStore } from '@/stores/room.store'

const state = () => useRoomStore.getState()
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-10T19:00:00Z') })
  sessionStorage.clear()
})

afterEach(() => {
  closeRoom()
  vi.useRealTimers()
})

describe('every game', () => {
  it('has its words, and every dish on a menu has a drawing', () => {
    for (const kind of GAME_KINDS)
      expect(GAME_INFO[kind].how.length, kind).toBeGreaterThan(0)
    const served = new Set(gameContent.roastie.menus.flatMap(menu => menu.dishes.map(dish => dish.id)))
    expect([...served].filter(id => !DRAWN_DISHES.includes(id))).toEqual([])
    expect(gameContent.claim.evidence.map(item => item.id).filter(id => !DRAWN_EVIDENCE.includes(id))).toEqual([])
    expect(gameContent.boot.items.map(item => item.id).filter(id => !DRAWN_ITEMS.includes(id))).toEqual([])
    expect(gameContent.lost.families.flatMap(family => family.items.map(item => item.id)).filter(id => !DRAWN_LOST.includes(id))).toEqual([])
  })

  it.each(GAME_KINDS.filter(kind => kind !== 'quiz'))('%s is played to the end by the pretend players, with nobody else doing a thing', async (kind) => {
    const code = await createRoom()
    await enterRoom(code)
    joinRoom('Beth', 3, 1)
    await pass(15_000)
    sendToRoom({ t: 'host.start', game: kind })
    for (let step = 0; step < 4_000 && state().room?.game?.phase !== 'results'; step++)
      await pass(500)
    expect(state().room?.game?.kind).toBe(kind)
    expect(state().room?.game?.phase).toBe('results')
  })
})

describe('in a minute values', () => {
  it('are written as the question writes them', async () => {
    const { formatValue } = await import('@/features/minute/format')
    const question = { id: 'q', text: 'q', min: 0, max: 30000, step: 1 }
    expect(formatValue({ ...question, prefix: '£' }, 12.5)).toBe('£12.5')
    expect(formatValue({ ...question, suffix: '°C' }, 21)).toBe('21°C')
    expect(formatValue({ ...question, suffix: 'steps' }, 25000)).toBe('25,000 steps')
    expect(formatValue({ ...question, suffix: 'times' }, 1)).toBe('1 time')
    expect(formatValue({ ...question, suffix: 'min' }, 1)).toBe('1 min')
  })
})
