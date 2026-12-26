import type { PlasticId } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { Shown } from '@/world/art/plate/paint-plate'
import type { Thing } from '@/world/art/plate/plan'
import { landing, movedAloud, roomFor, rowsTaken, stepped, wayAloud, whereAloud } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef, useState } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'
import { paintPlate } from '@/world/art/plate/paint-plate'
import { areaOf, planPlate, RIGHT } from '@/world/art/plate/plan'
import { useLifting } from './use-lifting'
import { useSettling } from './use-settling'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 500 }
const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const
const PUTS_BACK = ['x', 'X', 'Backspace', 'Delete']
/** For a screen reader on a phone, where there are no arrows to press. */
const STEPS = [['left', 'Move it left'], ['right', 'Move it right'], ['up', 'Move it back'], ['down', 'Move it forward']] as const

type Direction = typeof ARROWS[keyof typeof ARROWS]

/** One of the things to put on it. `name` is different for each: “Cable clips 2”. */
export interface BoardThing extends Shown {
  name: string
}

/**
 * A printer’s plate with whatever is to go on it: a finger drags things on, along and off, and turns one over with a tap.
 * There is a real button over each of them as well, which the arrows move, A turns and B puts back, and which says out loud
 * which way up it is and where. The rules of it are in core. This only says what somebody did.
 */
export function PlateBoard({ size, plastic, things, places = things, takes, isNeat, isCalm, hasMore = false, onPut, onTurn, onLift, onMore }: {
  /** Squares along each side. */
  size: number
  plastic: PlasticId
  things: readonly BoardThing[]
  /** Everything that has a place kept for it beside the plate, when that is more than can be seen: the rest is on another plate. */
  places?: readonly Thing[]
  /** How long a plate this many squares high takes, for the end of the rail and out loud. */
  takes: (tall: number) => { inShort: string, aloud: string }
  isNeat: boolean
  isCalm: boolean
  onPut: (id: number, at: { x: number, y: number }) => void
  onTurn: (id: number) => void
  /** Back beside the plate. */
  onLift: (id: number) => void
  /** Keeps a place for the button that adds something, whether or not there is anything to add. */
  hasMore?: boolean
  /** There is something else that could go on. */
  onMore?: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  // Everything keeps its place, whether or not it is in it, so nothing moves but what you move.
  const plan = useMemo(() => planPlate(width, height, size, places, hasMore), [width, height, size, places, hasMore])

  const [chosenId, setChosen] = useState<number | null>(null)
  const chosen = things.find(({ id }) => id === chosenId) ?? null
  const [before, setBefore] = useState(things)
  const [said, setSaid] = useState('')
  const tallOf = (all: readonly Shown[]) => Math.max(0, ...all.map(({ at, now }) => at ? now[2] : 0))
  if (before !== things) {
    setBefore(things)
    const words = things.map(thing => movedAloud(thing.name, thing.block, before.find(({ id }) => id === thing.id) ?? { ...thing, at: null }, thing)).filter(Boolean)
    if (words.length > 0)
      setSaid(`${words.length > 2 ? `${things.filter(({ at }) => at).length} on the plate.` : words.join(' ')} ${takes(tallOf(things)).aloud}`)
  }

  const others = (id: number) => things.flatMap(({ id: other, at, now }) => at && other !== id ? [{ ...at, block: now }] : [])
  function putNear(thing: BoardThing, x: number, y: number) {
    const [across, along] = thing.now
    const at = landing(size, others(thing.id), thing.now, { x: x - across / 2, y: y - along / 2 })
    if (at)
      onPut(thing.id, at)
  }
  function putAnywhere(thing: BoardThing) {
    const at = roomFor(rowsTaken(size, others(thing.id)), thing.now)
    return at ? onPut(thing.id, at) : setSaid(`${thing.name}. There’s no room for it that way round.`)
  }
  function step(thing: BoardThing, direction: Direction) {
    if (!thing.at)
      return putAnywhere(thing)
    const at = stepped(size, others(thing.id), { ...thing.at, block: thing.now }, direction)
    if (at)
      onPut(thing.id, at)
  }

  const { held, isStray, letGo, handlers } = useLifting({
    plan,
    things,
    pixel,
    onPut,
    onLift,
    onTap: (id) => {
      setChosen(id)
      onTurn(id)
    },
    // A tap for the block and a tap for the place is as good as a drag.
    onBare: ({ x, y }) => chosen && !chosen.at ? putNear(chosen, x, y) : undefined,
  })

  // While one is in your hand, the rail shows what it would come to if you let go.
  const lying = things.map(thing => thing.id === held?.id ? { ...thing, at: held.over } : thing)
  const tall = tallOf(lying)
  const tallest = lying.find(({ at, now }) => at && now[2] === tall)
  const nozzle = tallest ? tallest.at!.x + tallest.now[0] / 2 : size / 2
  useSettling({
    things,
    rail: tall,
    nozzle,
    isCalm,
    draw: useCallback(({ lifts, rail, nozzle: over }) => {
      const brush = canvas.current?.getContext('2d')
      if (!brush)
        return
      brush.imageSmoothingEnabled = false
      paintPlate(brush, plan, { things, plastic, held, chosen: chosenId, lifts, rail, nozzle: over, isNeat })
    }, [plan, things, plastic, held, chosenId, isNeat]),
  })

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (held && event.key === 'Escape') {
      event.stopPropagation()
      return letGo()
    }
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-block]')?.dataset.block
    const thing = things.find(one => `${one.id}` === id)
    if (!thing || event.ctrlKey || event.metaKey || event.altKey)
      return
    const direction = ARROWS[event.key as keyof typeof ARROWS]
    if (direction)
      step(thing, direction)
    else if (event.key.toLowerCase() === 'z' && !event.repeat)
      onTurn(thing.id)
    else if (PUTS_BACK.includes(event.key) && thing.at && !event.repeat)
      onLift(thing.id)
    else
      return
    // A and B belong to the block that you are on. Anywhere else on the page they are the page’s.
    event.preventDefault()
    event.stopPropagation()
  }

  const placed = (area: { x: number, y: number, width: number, height: number }) => ({ left: area.x * pixel, top: area.y * pixel, width: area.width * pixel, height: area.height * pixel })
  const spotOf = (thing: BoardThing) => placed(thing.at ? areaOf(plan, thing) : plan.places.get(thing.id)!)
  return (
    <div ref={box} data-testid="plate" className="lf-plated relative size-full overflow-hidden">
      <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
      <p aria-hidden="true" className="lf-rail-time" data-neat={isNeat || undefined} style={{ width: (plan.bed.x - RIGHT) * pixel, top: (plan.bed.y - tall * plan.scale.up - 3) * pixel }}><span>{tall > 0 ? takes(tall).inShort : ''}</span></p>
      <p className="sr-only" aria-live="polite">{said}</p>
      <div className="lf-blocks" role="group" aria-label={`The plate, ${size} squares by ${size}, and what goes on it`} onKeyDown={onKeyDown} {...handlers}>
        {things.map(thing => (
          <button
            key={thing.id}
            type="button"
            data-block={thing.id}
            data-haptics="none"
            aria-label={`${thing.name}. ${wayAloud(thing.block, thing.now)} ${whereAloud(thing.at)}`}
            aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Z X"
            style={{ ...spotOf(thing), zIndex: thing.at ? 1 + thing.at.y + thing.now[1] : 0 }}
            onFocus={() => setChosen(thing.id)}
            onClick={event => isStray(event) || onTurn(thing.id)}
          />
        ))}
        {onMore && plan.more ? <button type="button" data-more className="lf-one-more" aria-label="Add something else" style={placed(plan.more)} onClick={onMore}>+</button> : null}
      </div>
      {chosen
        ? (
            <div className="sr-only" role="group" aria-label={chosen.name}>
              {chosen.at
                ? (
                    <>
                      {STEPS.map(([direction, words]) => <button key={direction} type="button" tabIndex={-1} onClick={() => step(chosen, direction)}>{words}</button>)}
                      <button type="button" tabIndex={-1} onClick={() => onLift(chosen.id)}>Take it off</button>
                    </>
                  )
                : <button type="button" tabIndex={-1} onClick={() => putAnywhere(chosen)}>Put it on the plate</button>}
            </div>
          )
        : null}
    </div>
  )
}
