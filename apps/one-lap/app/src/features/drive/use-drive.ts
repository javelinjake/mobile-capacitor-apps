import type { RenderLoop } from '@ld/game'
import type { ColourId, Loop, Pace, SteerChange } from '@ld/one-lap-core'
import type { LapUnderWay } from './lap-under-way'
import type { LineUp } from './line-up'
import type { PaintedCar, Paints, Road } from './paint'
import type { View } from '@/lib/settings'
import { createRenderLoop } from '@ld/game'
import { placeAt } from '@ld/one-lap-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { haptics } from '@/lib/feedback/haptics'
import { followCar, stopCar } from '@/lib/sounds/sounds'
import { autopilotFor } from './autopilot'
import { createHud } from './hud'
import { startLap } from './lap-under-way'
import { paintScene, readPaints, roadOf, turnTowards } from './paint'
import { createThumbs } from './thumbs'

export type Phase = 'ready' | 'driving' | 'paused' | 'done'

export interface FinishedLap {
  pace: Pace
  steps: number
  changes: SteerChange[]
}

export interface DriveSetup {
  loop: Loop
  pace: Pace
  lineUp: LineUp
  me: { colour: ColourId, hasGoldWing: boolean }
  view: View
  showsNames: boolean
  hasMap: boolean
  onFinish: (lap: FinishedLap) => void
  /** Two minutes, and still not round. */
  onLost: () => void
}

/** Everything about the lap on the screen that is not React's: the car, the canvas and the clock. */
interface Rig {
  lap: LapUnderWay
  pilot: ReturnType<typeof autopilotFor>
  road: Road
  paints: Paints
  turned: number
  wasOnSand: boolean
  /** Nothing has moved since the last frame drawn, however long ago that was. */
  isFresh: boolean
}

/** More than this many of the screen's pixels to one of the page's is work nobody can see at speed. */
const MOST_DPR = 2

/**
 * Drives a lap on a canvas. What is on the canvas and the clock change every frame and go straight to the page; React is
 * only told when something starts, stops or finishes.
 */
export function useDrive(setup: DriveSetup) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(setup)
  latest.current = setup
  const rig = useRef<Rig | null>(null)
  const loop = useRef<RenderLoop | null>(null)
  const [phase, setPhase] = useState<Phase>('ready')
  const phaseNow = useRef<Phase>('ready')
  const [thumbs] = useState(createThumbs)
  const [hud] = useState(createHud)

  const moveTo = useCallback((next: Phase) => {
    phaseNow.current = next
    setPhase(next)
    loop.current?.setTier(next === 'driving' ? 'smooth' : 'still')
    if (next !== 'driving')
      stopCar()
  }, [])

  /** Puts the car back on the line. */
  const lineUpCar = useCallback(() => {
    const { loop: track, pace } = latest.current
    const lap = startLap(track, pace)
    rig.current = {
      lap,
      pilot: autopilotFor(track, pace),
      road: roadOf(track),
      paints: readPaints(),
      turned: Math.atan2(lap.car.hy, lap.car.hx),
      wasOnSand: false,
      isFresh: true,
    }
    hud.show({ steps: 0, gap: null, far: 0 })
  }, [hud])

  const draw = useCallback(() => {
    const element = canvas.current
    const pen = element?.getContext('2d')
    if (!element || !pen || !rig.current || element.clientWidth === 0)
      return
    const { lap, road, paints, turned } = rig.current
    const { lineUp: { best, mates, paceCar }, me, view, showsNames, hasMap } = latest.current
    const dpr = Math.min(MOST_DPR, globalThis.devicePixelRatio || 1)
    const [width, height] = [element.clientWidth, element.clientHeight]
    const [wide, high] = [Math.round(width * dpr), Math.round(height * dpr)]
    if (element.width !== wide || element.height !== high)
      Object.assign(element, { width: wide, height: high })
    const { car, marks } = lap
    const ghosts: PaintedCar[] = [...(paceCar ? [paceCar] : []), ...mates].map(({ trail, name, colour, hasGoldWing }) => ({ colour, hasGoldWing, place: placeAt(trail, car.t), opacity: 0.6, ...(showsNames ? { tag: name } : {}) }))
    if (best)
      ghosts.push({ ...me, place: placeAt(best, car.t), opacity: 0.38 })
    paintScene(pen, paints, { road, marks, ghosts, view, turned, car: { ...me, place: lap.place(), vx: car.vx, vy: car.vy, opacity: 1 } }, width, height, dpr, hasMap)
  }, [])

  const drive = useCallback((sinceDrawn: number) => {
    const at = rig.current
    if (!at)
      return
    const delta = at.isFresh ? 0 : sinceDrawn
    at.isFresh = false
    const { lap, pilot } = at
    const { car } = lap
    const want = pilot?.want ?? (() => thumbs.want())
    for (let go = 0; go < (pilot?.hurry ?? 1); go++)
      lap.advance(delta, want)
    at.turned = turnTowards(at.turned, car, Math.min(delta, 100) / 1000)
    if (car.isOnSand && !at.wasOnSand)
      haptics.tick('medium')
    at.wasOnSand = car.isOnSand

    const { lineUp: { best, against }, pace, onFinish, onLost } = latest.current
    const then = against?.reached[car.far]
    hud.show({ steps: car.t, gap: then !== undefined && then > 0 ? car.t - then : null, far: car.far })
    followCar({ speed: Math.hypot(car.vx, car.vy), slide: car.slide, isOnSand: car.isOnSand, side: lap.side(), ghost: ghostNoise(best, car) })

    if (car.isDone) {
      thumbs.letGo()
      moveTo('done')
      onFinish({ pace, steps: car.t, changes: [...lap.changes] })
    }
    else if (lap.isLost) {
      thumbs.letGo()
      lineUpCar()
      moveTo('ready')
      onLost()
    }
  }, [hud, lineUpCar, moveTo, thumbs])

  useEffect(() => {
    lineUpCar()
    const running = createRenderLoop({
      tier: 'still',
      pacing: { floor: 'standard' },
      render: ({ delta }) => {
        if (phaseNow.current === 'driving')
          drive(delta)
        draw()
      },
    })
    loop.current = running
    running.start()
    const resized = new ResizeObserver(() => running.invalidate())
    if (canvas.current)
      resized.observe(canvas.current)
    return () => {
      running.stop()
      resized.disconnect()
      stopCar()
    }
  }, [draw, drive, lineUpCar])

  // Whatever changes who is on the track, or how it is drawn, shows at once even while nothing moves.
  useEffect(() => loop.current?.invalidate())

  const start = useCallback(() => {
    lineUpCar()
    moveTo('driving')
  }, [lineUpCar, moveTo])

  return {
    canvas,
    phase,
    thumbs,
    hud,
    /** From the line, moving at once. */
    start,
    /** Back to the line, waiting for a thumb. */
    wait: useCallback(() => {
      thumbs.letGo()
      lineUpCar()
      moveTo('ready')
    }, [lineUpCar, moveTo, thumbs]),
    pause: useCallback(() => {
      if (phaseNow.current !== 'driving')
        return
      thumbs.letGo()
      moveTo('paused')
    }, [moveTo, thumbs]),
    carryOn: useCallback(() => {
      if (phaseNow.current !== 'paused' || !rig.current)
        return
      rig.current.isFresh = true
      moveTo('driving')
    }, [moveTo]),
  }
}

/** Your own ghost's engine, by how fast it is going and how far it has got from you. */
function ghostNoise(best: LineUp['best'], car: LapUnderWay['car']) {
  if (!best || car.t >= best.steps || car.t < 4)
    return null
  const here = placeAt(best, car.t)
  const before = placeAt(best, car.t - 4)
  return { speed: Math.hypot(here.x - before.x, here.y - before.y) * 30, apart: Math.hypot(here.x - car.x, here.y - car.y) }
}
