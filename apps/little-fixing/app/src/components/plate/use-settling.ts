import type { SoundName } from '@/lib/sound'
import type { Shown } from '@/world/art/plate/paint-plate'
import { isSameWay } from '@ld/little-fixing-core'
import { useLayoutEffect, useRef } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'

/** Everything about a plate that moves by itself: a block coming down the last little way, and the rail going up and down. */

/** Milliseconds for a block to come down, and between one and the next when a lot of them go on at once. */
const DOWN = 120
const TURN = 150
const APART = 45
/** Pixels off the ground that one starts from. */
const FROM = 9
const HOP = 7
/** How quickly the rail gets there: about this many milliseconds to be most of the way. */
const RAIL = 70

interface Moving { from: number, takes: number, isTurning: boolean }

function heightAt({ from, takes, isTurning }: Moving, now: number): number {
  const through = Math.min(1, Math.max(0, (now - from) / takes))
  return Math.round(isTurning ? HOP * Math.sin(Math.PI * through) : FROM * (1 - through * through))
}

/** What has changed about these since they were last drawn, and the sound of it. */
function changesBetween(before: readonly Shown[], after: readonly Shown[]): { moved: number[], turned: number[], sound: SoundName | null } {
  const was = new Map(before.map(thing => [thing.id, thing]))
  const isNew = (thing: Shown) => !was.has(thing.id)
  const turned = after.filter(thing => !isNew(thing) && !isSameWay(was.get(thing.id)!.now, thing.now)).map(({ id }) => id)
  const moved = after.filter(({ id, at }) => at && (was.get(id)?.at?.x !== at.x || was.get(id)?.at?.y !== at.y)).map(({ id }) => id)
  const isOff = after.some(({ id, at }) => !at && was.get(id)?.at) || before.some(({ id, at }) => at && !after.some(thing => thing.id === id))
  if (moved.length > 2)
    return { moved, turned: [], sound: 'blocks-down' }
  return { moved, turned, sound: moved.length > 0 ? 'block-down' : isOff ? 'block-off' : turned.length > 0 ? 'block-turn' : null }
}

/**
 * Draws the plate whenever something about it changes, and goes on drawing it until nothing is moving. When things should
 * keep still they are simply where they are.
 */
export function useSettling({ things, rail, nozzle, isCalm, draw }: {
  things: readonly Shown[]
  /** Where the rail should be, in squares, and the column the nozzle should be over. */
  rail: number
  nozzle: number
  isCalm: boolean
  draw: (moving: { lifts: ReadonlyMap<number, number>, rail: number, nozzle: number }) => void
}) {
  const before = useRef(things)
  const moving = useRef(new Map<number, Moving>())
  const at = useRef({ rail, nozzle })

  useLayoutEffect(() => {
    const { moved, turned, sound: name } = changesBetween(before.current, things)
    before.current = things
    if (!name)
      return
    const now = performance.now()
    moved.forEach((id, index) => moving.current.set(id, { from: now + index * APART, takes: DOWN, isTurning: false }))
    turned.filter(id => !moved.includes(id)).forEach(id => moving.current.set(id, { from: now, takes: TURN, isTurning: true }))
    sound.play(name)
    haptics.tick('light')
  }, [things])

  useLayoutEffect(() => {
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const near = isCalm ? 1 : 1 - Math.exp(-Math.max(0, now - last) / RAIL)
      last = now
      const close = (from: number, to: number) => Math.abs(to - from) < 0.03 ? to : from + (to - from) * near
      at.current = { rail: close(at.current.rail, rail), nozzle: close(at.current.nozzle, nozzle) }
      for (const [id, move] of moving.current) {
        if (isCalm || now >= move.from + move.takes)
          moving.current.delete(id)
      }
      draw({ lifts: new Map([...moving.current].map(([id, move]) => [id, heightAt(move, now)])), ...at.current })
      const isStill = moving.current.size === 0 && at.current.rail === rail && at.current.nozzle === nozzle
      frame = isStill ? 0 : requestAnimationFrame(step)
    }
    step(last)
    return () => cancelAnimationFrame(frame)
  }, [things, rail, nozzle, isCalm, draw])
}
