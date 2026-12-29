import type { CarDocument, PartDefinition, PlacementCandidate, PlacementSide } from '@ld/brick-car-core'
import type { AimPoint } from '@/stores/editor.store'
import { absoluteBoxes, contactPoint, findPlacements, getDefinition, mirrorSpot, nearestPlacement, placementSides } from '@ld/brick-car-core'
import { useMemo } from 'react'
import { play } from '@/lib/audio/sounds'
import { buzz } from '@/lib/feedback'
import { useEditor } from '@/stores/editor.store'
import { usePrefs } from '@/stores/prefs.store'

const RECENT_KEPT = 8

export interface HeldPiece {
  definition: PartDefinition | null
  candidates: readonly PlacementCandidate[]
  /** The spot showing, or -1. */
  focus: number
  side: PlacementSide
  bothSides: boolean
  /** Where the matching piece on the other side will go, when one will. */
  pair: { definition: PartDefinition, candidate: PlacementCandidate } | null
  hint: string
  aimAtSpot: (index: number) => void
  /** Shows the piece again after one has gone down, next to it. */
  resume: () => void
  place: () => void
}

/** A sensible first spot: the middle of the roof, or of the underside. */
function firstSpot(car: CarDocument, definition: PartDefinition, candidates: readonly PlacementCandidate[], side: PlacementSide): number {
  if (side === 'axle' || car.instances.length === 0)
    return candidates.length > 0 ? 0 : -1
  let low = [Infinity, Infinity, Infinity]
  let high = [-Infinity, -Infinity, -Infinity]
  for (const instance of car.instances) {
    const part = getDefinition(instance.defId, instance.defVersion)
    if (!part || part.wheel)
      continue
    for (const box of absoluteBoxes(instance, part)) {
      low = low.map((value, axis) => Math.min(value, box.min[axis]!))
      high = high.map((value, axis) => Math.max(value, box.min[axis]! + box.size[axis]!))
    }
  }
  return nearestPlacement(definition, candidates, [(low[0]! + high[0]!) / 2, side === 'under' ? low[1]! : high[1]!, (low[2]! + high[2]!) / 2])
}

/** The piece in the player's hand: every place it fits on the side they are building on, and the one it is showing at. */
export function usePlacement(car: CarDocument | null): HeldPiece {
  const { chosen, yaw, side: wantedSide, aim, mirror } = useEditor()
  const definition = chosen ? getDefinition(chosen) ?? null : null

  const all = useMemo(() => {
    if (!car || !definition)
      return []
    // A wheel only fits the way its axle end faces, so it is offered every way round; other pieces as they are turned.
    return findPlacements(definition, car.instances, getDefinition, definition.wheel ? [0, 1, 2, 3] : [yaw])
  }, [car, definition, yaw])
  const sides = useMemo(() => (definition ? placementSides(definition, all) : { first: 'top' as const, both: false }), [definition, all])
  const side = sides.both && wantedSide ? wantedSide : sides.first
  const candidates = useMemo(() => all.filter(candidate => candidate.side === side), [all, side])

  const focus = useMemo(() => {
    if (!car || !definition || !aim)
      return -1
    return aim === 'auto' ? firstSpot(car, definition, candidates, side) : nearestPlacement(definition, candidates, aim)
  }, [car, definition, candidates, side, aim])

  const pair = useMemo(() => {
    const spot = candidates[focus]
    const other = car && definition && spot && mirror ? mirrorSpot(car, definition.id, spot) : null
    const otherDefinition = other && getDefinition(other.defId)
    return other && otherDefinition && spot ? { definition: otherDefinition, candidate: { pos: other.pos, yaw: other.yaw, side: spot.side } } : null
  }, [car, definition, candidates, focus, mirror])

  const aimAtSpot = (index: number) => {
    const spot = candidates[index]
    if (definition && spot)
      useEditor.getState().aimAt(contactPoint(definition, spot))
  }

  const resume = () => {
    const state = useEditor.getState()
    const point: AimPoint | null = state.lastAim
    if (point)
      state.aimAt(point)
    else
      useEditor.setState({ aim: 'auto' })
  }

  const place = () => {
    const spot = candidates[focus]
    if (!definition || !spot)
      return
    const state = useEditor.getState()
    state.aimAt(contactPoint(definition, spot))
    const result = state.run({ type: 'place', defId: definition.id, pos: spot.pos, yaw: spot.yaw, colour: state.colour, mirror: pair !== null })
    if (!result?.ok)
      return
    play('snap')
    buzz('medium')
    const { prefs, update } = usePrefs.getState()
    update({ recentParts: [definition.id, ...prefs.recentParts.filter(id => id !== definition.id)].slice(0, RECENT_KEPT) })
  }

  const hint = !definition
    ? ''
    : candidates.length === 0
      ? definition.wheel ? 'Every axle is full. Add an axle under the car first.' : 'It does not fit this way round. Try turning it.'
      : side === 'axle'
        ? 'Tap a ring to choose an axle, then press Place'
        : focus < 0
          ? 'Tap the car to add another, or tap ✕ when you have enough'
          : 'Touch the car where you want it, then press Place'

  return { definition, candidates, focus, side, bothSides: sides.both, pair, hint, aimAtSpot, resume, place }
}
