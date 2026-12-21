import { describe, expect, it } from 'vitest'
import { createSharedSubscription } from '../src/shared-subscription'

const settle = () => new Promise(resolve => setTimeout(resolve, 0))

/** A fake native listener: counts live listeners and how often one was added. */
function fakeListener(startDelay = 0) {
  const state = { active: 0, started: 0 }
  const subscription = createSharedSubscription(async () => {
    if (startDelay)
      await new Promise(resolve => setTimeout(resolve, startDelay))
    state.active += 1
    state.started += 1
    return async () => {
      state.active -= 1
    }
  })
  return { state, subscription }
}

describe('createSharedSubscription', () => {
  it('starts once for many subscribers and stops after the last release', async () => {
    const { state, subscription } = fakeListener()

    const releaseA = subscription.subscribe()
    const releaseB = subscription.subscribe()
    await settle()
    expect(state.active).toBe(1)

    releaseA()
    await settle()
    expect(state.active).toBe(1)

    releaseB()
    await settle()
    expect(state.active).toBe(0)
  })

  it('cleans up a start that resolves after Strict Mode unmount', async () => {
    let active = 0
    let resolveStart: (stop: () => void) => void = () => {}
    const subscription = createSharedSubscription(() => new Promise((resolve) => {
      resolveStart = (stop) => {
        active += 1
        resolve(stop)
      }
    }))

    const release = subscription.subscribe()
    release()
    await settle()
    resolveStart(() => {
      active -= 1
    })
    await settle()

    expect(subscription.subscriberCount()).toBe(0)
    expect(active).toBe(0)
  })

  it('keeps one listener when Strict Mode mounts, unmounts and mounts in one tick', async () => {
    const { state, subscription } = fakeListener(5)

    const first = subscription.subscribe()
    first()
    const second = subscription.subscribe()
    await new Promise(resolve => setTimeout(resolve, 20))

    expect(state.active).toBe(1)

    second()
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(state.active).toBe(0)
  })

  it('does not add a second listener when a running one is released and resubscribed in one tick', async () => {
    const { state, subscription } = fakeListener()

    const first = subscription.subscribe()
    await settle()
    expect(state.started).toBe(1)

    first()
    const second = subscription.subscribe()
    await settle()

    expect(state.active).toBe(1)
    expect(state.started).toBe(1)

    second()
    await settle()
    expect(state.active).toBe(0)
  })

  it('starts again after a full stop', async () => {
    const { state, subscription } = fakeListener()

    subscription.subscribe()()
    await settle()
    const again = subscription.subscribe()
    await settle()

    expect(state.active).toBe(1)
    again()
    await settle()
    expect(state.active).toBe(0)
  })

  it('tries again on the next subscribe when starting fails', async () => {
    let fail = true
    let active = 0
    const subscription = createSharedSubscription(async () => {
      if (fail)
        throw new Error('plugin missing')
      active += 1
      return () => {
        active -= 1
      }
    })

    const first = subscription.subscribe()
    await settle()
    expect(active).toBe(0)
    first()

    fail = false
    const second = subscription.subscribe()
    await settle()
    expect(active).toBe(1)
    second()
    await settle()
    expect(active).toBe(0)
  })
})
