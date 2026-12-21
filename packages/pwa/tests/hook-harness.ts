/**
 * A minimal stand-in for React's useState and useEffect, so the hooks can be tested in node without a DOM or a
 * renderer. A spec mocks `react` with these. State updates apply at once; `current()` renders again to read them.
 */
type Cleanup = void | (() => void)

interface EffectSlot {
  deps?: readonly unknown[]
  cleanup?: Cleanup
  next?: () => Cleanup
}

let active: Harness<unknown> | null = null

function changed(previous: readonly unknown[] | undefined, next: readonly unknown[] | undefined) {
  if (!previous || !next)
    return true
  return previous.length !== next.length || next.some((value, index) => !Object.is(value, previous[index]))
}

class Harness<T> {
  private states: unknown[] = []
  private effects: EffectSlot[] = []
  private stateIndex = 0
  private effectIndex = 0
  private mounted = true

  constructor(private readonly hook: () => T) {}

  state<S>(initial: S | (() => S)): [S, (value: S | ((current: S) => S)) => void] {
    const index = this.stateIndex++
    if (!(index in this.states))
      this.states[index] = typeof initial === 'function' ? (initial as () => S)() : initial
    const set = (value: S | ((current: S) => S)) => {
      if (!this.mounted)
        return
      const current = this.states[index] as S
      this.states[index] = typeof value === 'function' ? (value as (current: S) => S)(current) : value
    }
    return [this.states[index] as S, set]
  }

  effect(effect: () => Cleanup, deps?: readonly unknown[]) {
    const index = this.effectIndex++
    const slot = this.effects[index] ?? (this.effects[index] = {})
    if (changed(slot.deps, deps)) {
      slot.next = effect
      slot.deps = deps
    }
  }

  render(): T {
    this.stateIndex = 0
    this.effectIndex = 0
    active = this as Harness<unknown>
    let result: T
    try {
      result = this.hook()
    }
    finally {
      active = null
    }
    for (const slot of this.effects) {
      if (!slot.next)
        continue
      if (typeof slot.cleanup === 'function')
        slot.cleanup()
      slot.cleanup = slot.next()
      slot.next = undefined
    }
    return result
  }

  unmount() {
    for (const slot of this.effects) {
      if (typeof slot.cleanup === 'function')
        slot.cleanup()
    }
    this.mounted = false
  }
}

// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix -- named after the React hook it replaces
export function useState<S>(initial: S | (() => S)) {
  if (!active)
    throw new Error('useState called outside renderHook')
  return active.state(initial)
}

// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix -- named after the React hook it replaces
export function useEffect(effect: () => Cleanup, deps?: readonly unknown[]) {
  if (!active)
    throw new Error('useEffect called outside renderHook')
  active.effect(effect, deps)
}

/** Renders a hook once and runs its effects. `current()` renders again and returns the latest value. */
export function renderHook<T>(hook: () => T) {
  const harness = new Harness(hook)
  harness.render()
  return {
    current: () => harness.render(),
    unmount: () => harness.unmount(),
  }
}
