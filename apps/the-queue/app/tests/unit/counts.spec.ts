import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Everything the counting code would have sent. */
const sent = vi.hoisted(() => ({ started: 0, events: [] as { name: string, properties?: Record<string, unknown> }[] }))
vi.mock('../../../../../packages/telemetry/src/browser', () => ({
  postHogSink: () => async () => {
    sent.started++
    return {
      capture: (name: string, properties?: Record<string, unknown>) => sent.events.push({ name, properties }),
      identify: () => undefined,
      reset: () => undefined,
      shutdown: () => undefined,
    }
  },
}))

const QUESTIONS = ['place_reached', 'rumour_spread', 'paywall_seen', 'unlock_bought', 'ending_reached']
const SECRET = 'My ex to ring'

/** The app as it is on a phone, with somewhere to send counts to. */
async function openApp() {
  const { game } = await import('@/lib/game/game')
  const { allowCounts, count } = await import('@/lib/services/counts')
  const { buy } = await import('@/lib/services/shop')
  await game.boot()
  await allowCounts(game.getView().save.settings.counts)
  return { game, allowCounts, count, buy }
}

/** From the doorstep of the coast to a stamped ticket, with something private said to the clerk. */
async function playToTheEnd({ game, buy }: Awaited<ReturnType<typeof openApp>>) {
  game.join()
  game.replace(save => ({ ...save, queue: { ...save.queue, place: 3, people: 159_999, played: 2600, arrivals: 200 } }))
  await buy({ id: 'pretend', price: '£2.99' })
  game.watch()
  game.replace(save => ({ ...save, queue: { ...save.queue, place: 4, people: 200_000 } }))
  game.spread()
  game.replace(save => ({ ...save, step: 'round', queue: { ...save.queue, place: 6, people: 70_000_000 } }))
  game.replace(save => ({ ...save, step: 'clerk' }))
  game.setDraft(SECRET)
  game.tellTheClerk()
  expect(game.getView().save.ticket?.wanted).toBe(SECRET)
}

beforeEach(() => {
  vi.stubEnv('VITE_POSTHOG_KEY', 'phc_test')
  vi.stubEnv('VITE_DATA_MODE', 'mock')
  Object.assign(sent, { started: 0, events: [] })
})
afterEach(async () => {
  const { game } = await import('@/lib/game/game')
  game.dispose()
  vi.resetModules()
  vi.unstubAllEnvs()
  localStorage.clear()
})

describe('counting', () => {
  it('is off to begin with, and then nothing’s sent or even fetched', async () => {
    const app = await openApp()
    expect(app.game.getView().save.settings.counts).toBe(false)
    await playToTheEnd(app)
    expect(sent).toEqual({ started: 0, events: [] })
  })

  it('answers the five questions once it’s on, and never says what was typed', async () => {
    // 1. Set up: somebody has said yes
    const app = await openApp()
    await app.allowCounts(true)
    // 2. Do one thing: play to the end, telling the clerk something private
    app.count({ name: 'paywall_seen', minutes: app.game.minutesPlayed() })
    await playToTheEnd(app)
    // 3. Check: only the five counts, and not a word of what was said
    expect([...new Set(sent.events.map(event => event.name))].sort()).toEqual([...QUESTIONS].sort())
    expect(JSON.stringify(sent.events)).not.toContain(SECRET)
    for (const { properties } of sent.events)
      expect(Object.keys(properties ?? {}).every(name => ['place', 'minutes', 'rumour', 'days'].includes(name))).toBe(true)
  })

  it('stops the moment it’s switched off', async () => {
    const app = await openApp()
    await app.allowCounts(true)
    await app.allowCounts(false)
    await playToTheEnd(app)
    expect(sent.events).toEqual([])
  })
})
