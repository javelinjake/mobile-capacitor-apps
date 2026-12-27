import type { lanternGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { Part } from './words'
import type { BenchPlan } from '@/world/art/big-days/lantern-walk/bench'
import { lanternGame as game, isDone, setUps, village, yearOf } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createBenchPainter, planBench, squareAt } from '@/world/art/big-days/lantern-walk/bench'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { usePane } from './use-pane'
import { AGAIN, folderFor, layWords, litWords, LONGEST, partsOfTheWay, partWords, pictureWords, START, THICK, TITLE } from './words'

type Thickness = lanternGame.Thickness
type Shown = Parameters<ReturnType<typeof import('@/world/art/big-days/lantern-walk/walk')['createPart']>>

const ID = 'lantern-walk'
const { ACROSS, howItShines, isLantern, thicknessAt, THICKNESSES, walkersFor } = game

/** Where the arrows go under the pane: the four thicknesses, the folder, and the lamp. */
const ROWS = [THICKNESSES.map(thickness => `thick-${thickness}`), ['back', 'on'], ['light']]
/** Somebody drawing with a finger is not kept waiting while every square is written down. */
const WRITE_DOWN_AFTER = 400

/**
 * The Lantern Walk: the one thing in the game that you draw. Lay thick on thin, light it, and carry it down to the harbour
 * with everybody behind you. There is nothing to get right, and nothing you draw is ever lost.
 */
export function LanternWalkPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const [{ before, half }] = useState(() => {
    const { isGoing, year, answer = '' } = save.bigDays[ID] ?? {}
    const isHalfDone = isGoing === true && year === yearOf(save.day) && isLantern(save.lantern)
    return { before: isHalfDone ? answer : save.lantern, half: isHalfDone ? save.lantern : null }
  })
  const [{ lantern, sheet, drawn }, change] = usePane(half)
  const [thickness, setThickness] = useState<Thickness>(3)
  const [at, setAt] = useState(Math.floor(ACROSS / 2) * ACROSS + ACROSS / 2)
  const [picked, setPicked] = useState<string | null>(null)
  const [timesLit, setTimesLit] = useState(0)
  /** Still at the bench, with it lit, or this far along the way. */
  const [stage, setStage] = useState<'drawing' | 'lit' | number>('drawing')
  const [saying, setSaying] = useState(START)
  useKeptFocus()

  const folder = useMemo(() => folderFor(save, before, drawn), [save, before, drawn])
  const page = Math.max(0, folder.findIndex(({ id }) => id === sheet))
  const parts = useMemo(() => partsOfTheWay(save, lantern), [save, lantern])
  const part = typeof stage === 'number' ? parts[stage]! : null
  const isDrawing = stage === 'drawing'
  /** Leafing through the folder is only looking, and costs nothing. */
  const hasBegun = drawn.length > 0
  const holder = brought ? 'printed' : 'guards'

  // Whatever you have drawn is yours, even if the phone goes flat before you light it.
  // Last year’s goes with it, or it would be gone from the folder by the time you came back.
  const keep = (went: string) => soFar({ went, lantern, ...(isLantern(before) ? { answer: before } : {}) })
  const write = useRef(keep)
  useEffect(() => {
    write.current = keep
  })
  useEffect(() => {
    if (!isDrawing || !hasBegun)
      return
    const waiting = setTimeout(() => write.current('left'), WRITE_DOWN_AFTER)
    return () => clearTimeout(waiting)
  }, [isDrawing, hasBegun, lantern])

  function lay(square: number, how: Thickness) {
    if (thicknessAt(lantern, square) === how)
      return
    change({ lay: how, on: square })
    haptics.tick('light')
    sound.play('lantern-lay')
  }
  /** What a square wants next: as thick as you have chosen, or thin again if it is that already. */
  const nextFor = (square: number): Thickness => thicknessAt(lantern, square) === thickness ? 0 : thickness

  function turnTo(to: number) {
    const next = folder[(to + folder.length) % folder.length]!
    change({ turnTo: next.id, lantern: next.lantern })
    setSaying(next.says)
    haptics.tick('light')
    sound.play('page')
  }

  function light() {
    setStage('lit')
    setPicked(null)
    setSaying(litWords(save, lantern, timesLit))
    setTimesLit(timesLit + 1)
    keep('left')
    haptics.tick('medium')
    sound.play('lantern-light')
  }

  function putOut() {
    setStage('drawing')
    setSaying(AGAIN)
    sound.play('lantern-out')
  }

  const how = { went: howItShines(lantern), lantern }
  function goOn(to: number) {
    if (to === parts.length)
      return done(how)
    if (to === 0)
      keep(how.went)
    setStage(to)
    setSaying(parts[to]!.saying)
    haptics.tick('light')
    sound.play(parts[to]!.at === 'quay' ? 'lantern-quay' : to % 2 === 0 ? 'lantern-steps' : 'lantern-hum')
  }

  function goAway() {
    if (part?.at === 'quay')
      return done(how)
    if (isDrawing && hasBegun)
      keep('left')
    leave()
  }

  const plan = useRef<BenchPlan | null>(null)
  const stroke = useRef<{ how: Thickness, square: number } | null>(null)
  function begin(point: ArtPoint) {
    const square = plan.current && squareAt(plan.current, point)
    stroke.current = null
    if (square === null)
      return
    stroke.current = { how: nextFor(square), square }
    setPicked(null)
    setAt(square)
    lay(square, stroke.current.how)
  }
  function drag(point: ArtPoint) {
    const square = plan.current && squareAt(plan.current, point)
    if (square === null || !stroke.current || square === stroke.current.square)
      return
    const { how: thick, square: from } = stroke.current
    // A quick finger skips squares, and the line is wanted whole.
    between(from, square).forEach(each => change({ lay: thick, on: each }))
    stroke.current = { how: thick, square }
    setAt(square)
    haptics.tick('light')
    sound.play('lantern-lay')
  }

  /** The arrows go about the pane, and off the bottom of it on to what is under it. */
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isDrawing)
      return
    if (THICKNESSES.some(each => String(each + 1) === event.key))
      return choose(Number(event.key) - 1 as Thickness)
    const [row, column] = [Math.floor(at / ACROSS), at % ACROSS]
    const move = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key]
    if (!move)
      return
    event.preventDefault()
    if (picked !== null) {
      const way = stepThrough(ROWS, picked, event.key)
      return goTo(way ?? (event.key === 'ArrowUp' ? null : picked))
    }
    const [across, down] = [column + move[0]!, row + move[1]!]
    if (down === ACROSS)
      return goTo(`thick-${thickness}`)
    if (across < 0 || across === ACROSS || down < 0)
      return
    setAt(down * ACROSS + across)
    haptics.tick('light')
  }
  function goTo(way: string | null) {
    setPicked(way)
    haptics.tick('light')
    document.getElementById(way === null ? 'lf-way-pane' : `lf-way-${way}`)?.focus()
  }
  function choose(to: Thickness) {
    setThickness(to)
    haptics.tick('light')
    sound.play('lantern-lay')
  }
  const wayTo = (id: string) => ({ 'id': `lf-way-${id}`, 'data-main': picked === id || undefined, 'data-picked': picked === id || undefined })

  const paintPart = usePart(part?.at ?? null, { save, lantern, holder })
  const { lamp } = useSprings({ lamp: isDrawing ? 0 : 1 }, isCalm).at
  const bench = useRef<ReturnType<typeof createBenchPainter> | null>(null)
  const paintBench = useCallback((brush: CanvasRenderingContext2D, { width, height }: ArtSize, seconds: number) => {
    if (plan.current?.width !== width || plan.current.height !== height) {
      plan.current = planBench(width, height)
      bench.current = createBenchPainter(plan.current)
    }
    bench.current!(brush, { lantern, holder, lamp: Math.min(1, Math.max(0, lamp)), at: isDrawing ? at : null, clock: isCalm ? 0 : seconds })
  }, [lantern, holder, lamp, at, isDrawing, isCalm])
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize, seconds: number) => (paintPart ?? paintBench)(brush, size, seconds, isCalm), [paintPart, paintBench, isCalm])

  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={part ? partWords(part.at, lantern) : pictureWords(lantern, !isDrawing)}
          paint={paint}
          isMoving={!isDrawing && !isCalm}
          isShow={part !== null}
          onLeave={goAway}
          onPoint={isDrawing ? begin : undefined}
          onDrag={isDrawing ? drag : undefined}
        >
          {isDrawing && (
            <button type="button" id="lf-way-pane" data-main={picked === null || undefined} data-haptics="none" className="sr-only" onClick={() => lay(at, nextFor(at))}>
              {layWords(nextFor(at), lantern, at)}
            </button>
          )}
        </BigDayPicture>
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={goAway}
      onKeyDown={onKeyDown}
      foot={isDrawing
        ? <button type="button" {...wayTo('light')} className="btn btn-accent flex-1" onClick={light}>Light it</button>
        : part
          ? <button type="button" className="btn btn-primary flex-1" onClick={() => goOn(stage as number + 1)}>{part.at === 'quay' ? 'Hang it on the rail' : 'On we go'}</button>
          : (
              <>
                <button type="button" className="btn btn-outline flex-auto px-1" onClick={putOut}>Change it</button>
                <button type="button" className="btn btn-primary flex-auto px-1" onClick={() => goOn(0)}>Off we go</button>
              </>
            )}
    >
      {!part && (
        <div className={`flex flex-col gap-1.5 ${isDrawing ? '' : 'invisible'}`} inert={!isDrawing}>
          <div role="group" aria-label="How thick" data-arrows className="lf-ways lf-ways-four">
            {THICKNESSES.map(each => (
              <button key={each} type="button" {...wayTo(`thick-${each}`)} aria-pressed={thickness === each} aria-label={THICK[each].long} className="lf-way" onClick={() => choose(each)}>
                <span className="lf-slab" data-thick={each} />
                <span>{THICK[each].name}</span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="Wren’s folder" className="flex items-center gap-1.5">
            <button type="button" {...wayTo('back')} aria-label="The one before" data-haptics="none" className="lf-turn" onClick={() => turnTo(page - 1)}>◀</button>
            <div className="min-w-0 flex-1 text-center leading-none">
              <RoomFor longest="The lighthouse"><p className="text-xl leading-none">{folder[page]!.name}</p></RoomFor>
              <p className="text-sm">{`${page + 1} of ${folder.length} in the folder`}</p>
            </div>
            <button type="button" {...wayTo('on')} aria-label="The one after" data-haptics="none" className="lf-turn" onClick={() => turnTo(page + 1)}>▶</button>
          </div>
        </div>
      )}
    </MatPage>
  )
}

/** Every square on the straight line from one to the other, but not the first. */
function between(from: number, to: number): number[] {
  const [fromX, fromY, toX, toY] = [from % ACROSS, Math.floor(from / ACROSS), to % ACROSS, Math.floor(to / ACROSS)]
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY))
  return Array.from({ length: steps }, (_, step) => {
    const share = (step + 1) / steps
    return Math.round(fromY + (toY - fromY) * share) * ACROSS + Math.round(fromX + (toX - fromX) * share)
  })
}

/** The walk is painted from the places themselves, which are only fetched for somebody who has come this far. */
function usePart(at: Part['at'] | null, { save, lantern, holder }: { save: BigDayPageProps['save'], lantern: lanternGame.Lantern, holder: 'printed' | 'guards' }) {
  const [make, setMake] = useState<{ part: typeof import('@/world/art/big-days/lantern-walk/walk')['createPart'] } | null>(null)
  useEffect(() => {
    let isHere = true
    void import('@/world/art/big-days/lantern-walk/walk').then(({ createPart }) => {
      if (isHere)
        setMake({ part: createPart })
    })
    return () => {
      isHere = false
    }
  }, [])
  // The save changes as you go, and nothing in the picture is drawn from what changes.
  const [begun] = useState(save)
  return useMemo(() => make && at && fromNow(make.part(at, {
    save: begun,
    lantern,
    holder,
    walkers: walkersFor(begun),
    met: setUps[ID]!.comes.filter(({ room, isAfter }) => room === 'harbour' && !isAfter).map(({ who }) => who),
    hasLight: isDone(village, begun, 'lens-gear'),
  })), [make, at, begun, lantern, holder])
}

/** The clock of the picture goes on from the last part. Each of these starts at nought. */
function fromNow(paint: (...shown: Shown) => void) {
  let began: number | null = null
  return (...[brush, size, seconds, isCalm]: Shown) => {
    began ??= seconds
    paint(brush, size, seconds - began, isCalm)
  }
}
