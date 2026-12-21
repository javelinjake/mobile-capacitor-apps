import { DEFAULT_CONFIG as config } from '@ld/roomsnug-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeRoom, createRoom, enterRoom, joinRoom, sendToRoom } from '@/lib/room/client'
import { useRoomStore } from '@/stores/room.store'

/**
 * The whole path a phone takes, against the practice room: the same client, the same rules and the same messages as
 * the live server, with pretend players. Time is faked, so a ten-question quiz takes a moment.
 */
const state = () => useRoomStore.getState()
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

async function seatBeth() {
  const code = await createRoom()
  await enterRoom(code)
  expect(state().phase).toBe('join')
  joinRoom('Beth', 3, 1)
  await pass(200)
  expect(state().phase).toBe('in')
  return code
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-10T19:00:00Z') })
  sessionStorage.clear()
})

afterEach(() => {
  closeRoom()
  vi.useRealTimers()
})

describe('the practice room', () => {
  it('seats the first player as host, then the pretend players walk in', async () => {
    await seatBeth()
    const room = state().room!
    expect(room.hostId).toBe(room.you)
    expect(room.players.map(player => player.name)).toEqual(['Beth'])
    await pass(15_000)
    expect(state().room!.players).toHaveLength(4)
    // Pictures are unique, colours may repeat.
    expect(new Set(state().room!.players.map(player => player.counter)).size).toBe(4)
  })

  it('plays a whole Quick Quiz to the final scores', async () => {
    await seatBeth()
    await pass(15_000)
    sendToRoom({ t: 'host.start', game: 'quiz', pace: 'quick' })
    let answered = 0
    for (let step = 0; step < 2_000; step++) {
      await pass(250)
      const game = state().room?.game
      if (game?.kind !== 'quiz')
        continue
      if (game.phase === 'results')
        break
      // The correct answer is never on the phone while the question is open.
      if (game.phase === 'question') {
        expect(game.reveal).toBeNull()
        if (game.yourChoice === null && Date.now() + state().clockOffset >= game.revealAt) {
          sendToRoom({ t: 'quiz.answer', index: game.index, choice: 0, elapsedMs: 1_000 })
          answered++
        }
      }
    }
    const game = state().room!.game!
    expect(game.kind).toBe('quiz')
    expect(game.phase).toBe('results')
    if (game.kind === 'quiz') {
      expect(answered).toBe(game.total)
      expect(game.ranking).toHaveLength(4)
      expect(game.ranking.map(rank => rank.rank)).toEqual([...game.ranking.map(rank => rank.rank)].sort((a, b) => a - b))
    }
  })

  it('waits for the host on the relaxed pace, and goes on when they tap Next', async () => {
    await seatBeth()
    await pass(15_000)
    sendToRoom({ t: 'host.start', game: 'quiz', pace: 'manual' })
    let reveal = false
    for (let step = 0; step < 400 && !reveal; step++) {
      await pass(250)
      const game = state().room?.game
      if (game?.kind === 'quiz' && game.phase === 'question' && game.yourChoice === null && Date.now() + state().clockOffset >= game.revealAt)
        sendToRoom({ t: 'quiz.answer', index: game.index, choice: 0, elapsedMs: 1_000 })
      reveal = game?.kind === 'quiz' && game.phase === 'reveal'
    }
    expect(reveal).toBe(true)
    await pass(30_000)
    const waiting = state().room!.game
    expect(waiting?.kind === 'quiz' && waiting.phase === 'reveal' && waiting.manual).toBe(true)
    sendToRoom({ t: 'host.next' })
    await pass(300)
    const next = state().room!.game
    expect(next?.kind === 'quiz' && next.phase).toBe('question')
  })

  it('rides Hold My Tea: the levels come round on the beat, through a bell, to the results', async () => {
    await seatBeth()
    await pass(15_000)
    sendToRoom({ t: 'host.start', game: 'tea' })
    sendToRoom({ t: 'host.next' })
    await pass(300)
    sendToRoom({ t: 'tea.ready' })
    let rang = false
    let level = 100
    const seen = new Set<string>()
    for (let step = 0; step < 400; step++) {
      await pass(250)
      const game = state().room?.game
      if (game?.kind !== 'tea' || game.phase === 'results')
        break
      if (game.phase !== 'ride')
        continue
      const elapsed = Date.now() + state().clockOffset - game.rideStartAt
      if (elapsed >= 0 && step % 8 === 0)
        sendToRoom({ t: 'tea.level', level: level-- })
      if (!rang && elapsed >= 10_000) {
        sendToRoom({ t: 'tea.bell' })
        rang = true
      }
      if (elapsed > 0)
        seen.add(JSON.stringify(game.levels))
    }
    const game = state().room!.game!
    expect(game.kind === 'tea' && game.phase).toBe('results')
    expect(rang).toBe(true)
    // Many different sets of levels arrived during the ride, not just one at the start and one at the end.
    expect(seen.size).toBeGreaterThan(10)
  })

  it('has the pretend players tap again when a paused Wait for It count starts over', async () => {
    await seatBeth()
    await pass(15_000)
    sendToRoom({ t: 'host.start', game: 'wait' })
    sendToRoom({ t: 'host.next' })
    const wait = () => {
      const game = state().room?.game
      return game?.kind === 'wait' ? game : null
    }
    const elapsed = () => Date.now() + state().clockOffset - wait()!.startAt
    // The first count, until well after every pretend player has tapped (round one is 10 seconds; they drift 1.5).
    for (let step = 0; step < 200 && !(wait()?.phase === 'count' && wait()!.startAt > 0 && elapsed() > 12_500); step++)
      await pass(250)
    sendToRoom({ t: 'host.pause' })
    await pass(500)
    sendToRoom({ t: 'host.resume' })
    await pass(500)
    expect(wait()!.phase).toBe('brief')
    for (let step = 0; step < 200 && wait()?.phase !== 'count'; step++)
      await pass(250)
    let revealedAt: number | null = null
    for (let step = 0; step < 200 && revealedAt === null; step++) {
      await pass(250)
      if (wait()!.phase === 'count' && wait()!.yourTap === null && elapsed() >= 10_000)
        sendToRoom({ t: 'wait.tap', round: 0, elapsedMs: Math.round(elapsed()) })
      if (wait()!.phase === 'reveal')
        revealedAt = elapsed()
    }
    // Everyone tapped, so the count closed early, long before it would run out on its own.
    expect(revealedAt).not.toBeNull()
    expect(revealedAt!).toBeLessThan(config.wait.firstTargetMs + config.wait.zeroAtMs - 2_000)
    expect(Object.keys(wait()!.reveal!.taps)).toHaveLength(4)
  })

  it('gives the same seat back after the page is closed and opened again', async () => {
    const code = await seatBeth()
    await pass(15_000)
    const you = state().room!.you
    closeRoom()
    expect(state().phase).toBe('idle')
    await enterRoom(code)
    await pass(200)
    expect(state().phase).toBe('in')
    expect(state().room!.you).toBe(you)
    expect(state().room!.players).toHaveLength(4)
  })

  it('says there is no room for a code nobody has', async () => {
    await enterRoom('ZZZZZ')
    expect(state().phase).toBe('gone')
    expect(state().gone).toBe('no-room')
  })
})
