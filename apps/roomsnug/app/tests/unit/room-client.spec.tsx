import type { ClientMessage, GameMessage, RoomSummary, RoomView, ServerMessage } from '@ld/roomsnug-core'
import type { FindResult, LinkClose, LinkHandlers, RoomService } from '@/lib/room/types'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { appConfig } from '@/config/app.config'
import { useRoomSend } from '@/hooks/use-room'
import { closeRoom, enterRoom, sendToRoom } from '@/lib/room/client'
import { forgetSeat, loadSeat, saveSeat } from '@/lib/room/seat'
import { useRoomStore } from '@/stores/room.store'

/**
 * The client against a pretend room service whose lines the test opens, feeds and drops by hand, so the order of
 * events on a bad network can be set exactly.
 */
interface FakeLink {
  handlers: LinkHandlers
  sent: ClientMessage[]
  open: boolean
  closed: boolean
}

const fake = vi.hoisted(() => ({
  links: [] as FakeLink[],
  find: null as null | ((code: string) => FindResult | Promise<FindResult>),
}))

vi.mock('@/lib/room/room-service', () => {
  const service: RoomService = {
    create: async () => ({ code: 'BCDFG', joinToken: 'join-1' }),
    find: async code => fake.find!(code),
    open: (_code, _joinToken, handlers) => {
      const link: FakeLink = { handlers, sent: [], open: false, closed: false }
      fake.links.push(link)
      return {
        send: (message) => {
          if (!link.open || link.closed)
            return false
          link.sent.push(message)
          return true
        },
        check: () => {},
        close: () => {
          link.closed = true
        },
      }
    },
  }
  return { roomService: async () => service }
})

const CODE = 'BCDFG'
const OTHER = 'PLMNK'
const summary = (code: string, joinToken = 'join-1') => ({ code, joinToken, themeId: 'sky-orange', ended: false, hostName: 'Sam', players: 2, full: false, takenCounters: [0, 1] }) as RoomSummary
const view = (extra: Partial<RoomView> = {}) => ({ code: CODE, you: 'p1', hostId: 'p1', players: [], game: null, status: 'lobby', ...extra }) as unknown as RoomView

const state = () => useRoomStore.getState()
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const latest = () => fake.links.at(-1)!

function opens(link = latest()) {
  link.open = true
  link.handlers.onOpen()
}
function says(message: ServerMessage, link = latest()) {
  link.handlers.onMessage(message)
}
function drops(close: LinkClose = { gone: false, opened: true }, link = latest()) {
  link.open = false
  link.handlers.onClose(close)
}
/** The server lets the phone in: the room's state first, then the welcome, as the real one sends them. */
async function letIn(link = latest()) {
  opens(link)
  says({ t: 'state', room: view() }, link)
  says({ t: 'welcome', playerId: 'p1', reconnectToken: 'token-1', serverNow: 0 }, link)
  await pass(0)
}

/** Back in a room this phone already has a seat in. */
async function seated() {
  await saveSeat(CODE, { playerId: 'p1', reconnectToken: 'token-1', joinToken: 'join-1' })
  await act(() => enterRoom(CODE))
  await pass(0)
  await letIn()
  expect(state().phase).toBe('in')
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-10T19:00:00Z') })
  fake.links = []
  fake.find = code => ({ ok: true, summary: summary(code) })
})

afterEach(async () => {
  cleanup()
  closeRoom()
  await forgetSeat(CODE)
  await forgetSeat(OTHER)
  vi.useRealTimers()
})

describe('the line to the room', () => {
  it('ignores a late close from the line it has already replaced', async () => {
    await seated()
    const first = latest()
    drops()
    expect(state().phase).toBe('reconnecting')
    await pass(appConfig.reconnect.waitsMs[0])
    const second = latest()
    expect(second).not.toBe(first)
    await letIn(second)
    expect(state().phase).toBe('in')
    // The old socket's close event turns up only now.
    first.handlers.onClose({ gone: false, opened: true })
    await pass(10_000)
    expect(state().phase).toBe('in')
    expect(second.closed).toBe(false)
    expect(fake.links).toHaveLength(2)
  })

  it('ignores a message from the line it has already replaced', async () => {
    await seated()
    const first = latest()
    drops()
    await pass(appConfig.reconnect.waitsMs[0])
    says({ t: 'error', code: 'room-ended', message: 'Ended' }, first)
    expect(state().phase).toBe('reconnecting')
  })

  it('asks whether the room is still there when a line is refused before it opens, and leaves if it has ended', async () => {
    await seated()
    drops()
    await pass(appConfig.reconnect.waitsMs[0])
    fake.find = () => ({ ok: false, reason: 'no-room' })
    drops({ gone: false, opened: false })
    await pass(0)
    expect(state().phase).toBe('gone')
    expect(state().gone).toBe('ended')
    expect(await loadSeat(CODE)).toBeNull()
    await pass(60_000)
    expect(fake.links).toHaveLength(2)
  })

  it('leaves when the code now belongs to a different room', async () => {
    await seated()
    drops()
    await pass(appConfig.reconnect.waitsMs[0])
    fake.find = code => ({ ok: true, summary: summary(code, 'join-2') })
    drops({ gone: false, opened: false })
    await pass(0)
    expect(state().gone).toBe('ended')
  })

  it('waits a minute before trying again when the server says slow down', async () => {
    await seated()
    drops()
    await pass(appConfig.reconnect.waitsMs[0])
    fake.find = () => ({ ok: false, reason: 'slow-down' })
    drops({ gone: false, opened: false })
    await pass(appConfig.reconnect.slowDownMs - 1_000)
    expect(fake.links).toHaveLength(2)
    expect(state().phase).toBe('reconnecting')
    await pass(1_000)
    expect(fake.links).toHaveLength(3)
  })

  it('stops trying after a few minutes and says it could not reach the room', async () => {
    await seated()
    fake.find = () => ({ ok: false, reason: 'offline' })
    drops()
    for (let step = 0; step < 100 && state().phase !== 'gone'; step++) {
      await pass(10_000)
      if (latest().open === false && !latest().closed)
        drops({ gone: false, opened: false })
      await pass(0)
    }
    expect(state().phase).toBe('gone')
    expect(state().gone).toBe('offline')
    expect(fake.links.length).toBeLessThanOrEqual(appConfig.reconnect.attempts + 1)
    // The seat is kept, so opening the room again takes it back.
    expect(await loadSeat(CODE)).not.toBeNull()
  })

  it('says whether a message went', async () => {
    await seated()
    expect(sendToRoom({ t: 'host.next' })).toBe(true)
    drops()
    expect(sendToRoom({ t: 'host.next' })).toBe(false)
    await pass(appConfig.reconnect.waitsMs[0])
    opens()
    // Open, but not let back in yet.
    expect(sendToRoom({ t: 'host.next' })).toBe(false)
  })
})

describe('leaving and joining quickly', () => {
  /** The next room's lookup waits until the test lets it answer, so the old room's work can finish first. */
  function slowFind() {
    let answer = () => {}
    fake.find = code => new Promise((resolve) => {
      answer = () => resolve({ ok: true, summary: summary(code) })
    })
    return () => answer()
  }

  it('does not let a welcome for the old room mark the new one in', async () => {
    await saveSeat(CODE, { playerId: 'p1', reconnectToken: 'token-1', joinToken: 'join-1' })
    await act(() => enterRoom(CODE))
    await pass(0)
    opens()
    says({ t: 'state', room: view() })
    // The welcome saves the seat before it lets the phone in. While it does, the person goes to another room.
    says({ t: 'welcome', playerId: 'p1', reconnectToken: 'token-2', serverNow: 0 })
    const answer = slowFind()
    closeRoom()
    void enterRoom(OTHER)
    await pass(0)
    expect(state().code).toBe(OTHER)
    expect(state().phase).toBe('finding')
    answer()
    await pass(0)
    expect(state().phase).toBe('join')
  })

  it('does not let a kick from the old room end the new one', async () => {
    await seated()
    says({ t: 'kicked' })
    const answer = slowFind()
    closeRoom()
    void enterRoom(OTHER)
    await pass(0)
    expect(state().phase).toBe('finding')
    answer()
    await pass(0)
    expect(state().code).toBe(OTHER)
    expect(state().phase).toBe('join')
  })
})

type Answer = Extract<GameMessage, { t: 'quiz.answer' }>

/** A screen with one answer to give: shows "held" while the answer waits for the room. */
function AnswerButton({ confirmed }: { confirmed: boolean }) {
  const answer = useRoomSend<Answer>(0, () => confirmed)
  return (
    <button type="button" onClick={() => answer.send({ t: 'quiz.answer', index: 0, choice: 2, elapsedMs: 100 })}>
      {answer.waiting ? 'held' : 'free'}
    </button>
  )
}

describe('a message the room must not miss', () => {
  it('is held through a reconnect and sent again once the phone is back in', async () => {
    await seated()
    const first = latest()
    drops()
    render(<AnswerButton confirmed={false} />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button').textContent).toBe('held')
    expect(first.sent.some(message => message.t === 'quiz.answer')).toBe(false)
    await pass(appConfig.reconnect.waitsMs[0])
    await letIn()
    expect(latest().sent.filter(message => message.t === 'quiz.answer')).toHaveLength(1)
    expect(screen.getByRole('button').textContent).toBe('held')
  })

  it('is let go once the room shows it, and not sent again', async () => {
    await seated()
    const { rerender } = render(<AnswerButton confirmed={false} />)
    fireEvent.click(screen.getByRole('button'))
    expect(latest().sent.filter(message => message.t === 'quiz.answer')).toHaveLength(1)
    rerender(<AnswerButton confirmed />)
    expect(screen.getByRole('button').textContent).toBe('free')
    drops()
    await pass(appConfig.reconnect.waitsMs[0])
    await letIn()
    expect(latest().sent.some(message => message.t === 'quiz.answer')).toBe(false)
  })

  it('is let go when the room refuses it, so the player can try again', async () => {
    await seated()
    render(<AnswerButton confirmed={false} />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button').textContent).toBe('held')
    act(() => says({ t: 'error', code: 'not-now', message: 'Too late' }))
    expect(screen.getByRole('button').textContent).toBe('free')
  })
})
