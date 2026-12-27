import type { Spring } from './springs'
import { useRef, useState } from 'react'
import { isStill, sprung, still } from './springs'
import { useFrames } from './use-frames'

export interface Springs<Name extends string> {
  /** Where each of them is, this frame. */
  at: Record<Name, number>
  /** Gives one a push, to come back from by itself. */
  push: (name: Name, speed: number) => void
  /** Puts one somewhere at once, to go from there. */
  put: (name: Name, at: number) => void
}

/**
 * A few numbers that follow where they are told to be, and are a little late and a little springy about it: something put
 * down, turned over or moved along. Only to look at. With things calm they are where they are going, and nothing moves.
 */
export function useSprings<Name extends string>(to: Record<Name, number>, isCalm: boolean): Springs<Name> {
  const names = Object.keys(to) as Name[]
  const each = <Value>(make: (name: Name) => Value) => Object.fromEntries(names.map(name => [name, make(name)])) as Record<Name, Value>
  const [springs, setSprings] = useState(() => each(name => still(to[name])))
  const now = useRef<Record<Name, Spring>>(springs)

  function show(next: Record<Name, Spring>) {
    now.current = next
    setSprings(next)
  }

  useFrames(!isCalm && names.some(name => !isStill(springs[name], to[name])), seconds => show(each(name => sprung(now.current[name], to[name], seconds))))

  return {
    at: isCalm ? to : each(name => springs[name].at),
    push: (name, speed) => show({ ...now.current, [name]: { ...now.current[name], speed: now.current[name].speed + speed } }),
    put: (name, at) => show({ ...now.current, [name]: still(at) }),
  }
}
