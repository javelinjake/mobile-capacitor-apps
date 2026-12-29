import type { CarDocument, RunState } from '@ld/brick-car-core'
import type { RefObject } from 'react'
import type { Hud } from './RunHud'
import type { EngineSound } from '@/lib/audio/engine-sound'
import type { DriveStage } from '@/lib/engine/drive-stage'
import { compileVehicle, endRun, getChallenge, getDefinition, initialRun, momentOnClock, PHYSICS_V1, planReset, ReplayRecorder, runReadout, startRun, worthAFilm } from '@ld/brick-car-core'
import { useAppState } from '@ld/native/react'
import { useToast } from '@ld/ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { createEngineSound } from '@/lib/audio/engine-sound'
import { play, stopMusic } from '@/lib/audio/sounds'
import { TickCountdown } from '@/lib/countdown'
import { ENVIRONMENTS } from '@/lib/environments'
import { buzz } from '@/lib/feedback'
import { drawSimply } from '@/lib/graphics'
import { bindKeyboard } from '@/lib/input/drive-input'
import { saveRun } from '@/lib/run-session'
import { getCar } from '@/lib/storage/db'
import { usePrefs } from '@/stores/prefs.store'

export type Phase = 'loading' | 'countdown' | 'running' | 'paused' | 'film' | 'saving'

/** Challenges that keep how far you got if you leave part-way. */
const PROGRESS_RULES = new Set(['mud', 'climb'])
/** How often the readout is refreshed, ms: often enough to read, seldom enough to cost nothing. */
const HUD_EVERY = 100
/** In free drive, how long the offer to watch a crash again stays up, ms. */
const OFFER_FOR = 9000

/**
 * One attempt at a challenge: the countdown, the run itself, reset and pause, the slow-motion film, and what happens
 * when it ends. All the rules are the pure functions in the rules package; this feeds them what the simulation reports
 * each tick, and tells the screen what to show.
 */
export function useRun(challengeId: string, carId: string, canvasRef: RefObject<HTMLCanvasElement | null>) {
  const navigate = useNavigate()
  const toast = useToast()
  const stageRef = useRef<DriveStage | null>(null)
  const runRef = useRef<RunState>(initialRun())
  const carRef = useRef<CarDocument | null>(null)
  const startedRef = useRef(0)
  const savingRef = useRef(false)
  const recorderRef = useRef<ReplayRecorder | null>(null)
  const engineRef = useRef<EngineSound | null>(null)
  const countdownRef = useRef<TickCountdown | null>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const [count, setCount] = useState(3)
  const [attempt, setAttempt] = useState(0)
  const [problems, setProblems] = useState<string[]>([])
  const [hud, setHud] = useState<Hud>({ time: 0, speed: 0, lines: [] })
  const [shot, setShot] = useState({ index: 0, count: 1 })
  const [notice, setNotice] = useState<string | null>(null)
  const [canWatch, setCanWatch] = useState(false)
  const [frameRate, setFrameRate] = useState('')
  const { onPause } = useAppState()

  const quiet = useCallback(() => {
    engineRef.current?.stop()
    engineRef.current = null
  }, [])

  function startEngine() {
    const { effectsVolume, muted } = usePrefs.getState().prefs
    quiet()
    engineRef.current = muted || getChallenge(challengeId)?.power !== 'powered' ? null : createEngineSound(effectsVolume)
  }

  const pauseNow = useCallback(() => {
    stageRef.current?.setPaused(true)
    quiet()
    setPhase(current => (current === 'running' || current === 'countdown' ? 'paused' : current))
  }, [quiet])

  useEffect(() => onPause(() => {
    if (stageRef.current)
      pauseNow()
  }), [onPause, pauseNow])

  /** Save the run as it stands. Used when a run ends and when a progress run is left early. */
  async function save(reason?: string) {
    const car = carRef.current
    const active = stageRef.current
    const current = getChallenge(challengeId)
    if (!car || !active || !current || savingRef.current)
      return null
    savingRef.current = true
    if (reason)
      runRef.current = endRun(runRef.current, active.tickCount, reason)
    const compiled = compileVehicle(car, getDefinition)
    if (!compiled.ok)
      return null
    const { startTick, endTick } = runRef.current
    const footage = active.footage()
    if (footage && recorderRef.current && startTick !== null && endTick !== null)
      recorderRef.current.moment = momentOnClock(footage.moment, startTick / PHYSICS_V1.tickHz, (endTick - startTick) / PHYSICS_V1.tickHz)
    const settings = usePrefs.getState().prefs
    const saved = await saveRun({
      car,
      vehicle: compiled.vehicle,
      definition: current,
      run: runRef.current,
      settings: { steeringHelp: settings.steeringHelp, motor: current.power === 'powered', camera: settings.camera },
      startedAt: startedRef.current,
      endedAt: Date.now(),
      recorder: recorderRef.current,
    })
    return saved.record.id
  }

  /** The slow-motion film of the best crash or jump. Resolves when it has been watched or skipped. */
  function watch() {
    return new Promise<void>((resolve) => {
      quiet()
      const started = stageRef.current?.playFilm((index, count) => setShot({ index, count }), resolve)
      if (started)
        setPhase('film')
      else
        resolve()
    })
  }

  /** Back on the wheels and in one piece: at the last gate in a scored run (which makes it practice), at the start in free drive. */
  function reset() {
    const active = stageRef.current
    const current = getChallenge(challengeId)
    const plan = active && current ? planReset(current, runRef.current) : null
    if (!active || !current || !plan)
      return
    if (plan.scored)
      recorderRef.current?.event({ t: ((active.tickCount - (runRef.current.startTick ?? 0)) / PHYSICS_V1.tickHz), kind: 'reset' })
    runRef.current = plan.run
    active.resetOnGround(plan.point)
    active.setMotor(current.power === 'powered' && runRef.current.scratch.cut !== 1)
    setNotice(null)
  }

  /**
   * Go to another screen. The scene stops drawing first and stays on its last picture: React swaps screens in small
   * steps between frames, and on a slow phone frames that long left it waiting for many seconds.
   */
  function goTo(to: string, options?: { replace: boolean }) {
    const { prefs, update } = usePrefs.getState()
    if (stageRef.current?.watch.struggling && !prefs.graphicsChosen && !drawSimply(prefs)) {
      update({ graphics: 'simple' })
      toast.push('Simpler graphics are on now, to keep the game smooth. You can change it in Settings.', 'info')
    }
    stageRef.current?.stop()
    void navigate(to, options)
  }

  /** Leave through the pause menu. A mud or climb attempt keeps how far it got. */
  async function leave(to: string) {
    const current = getChallenge(challengeId)
    if (current && PROGRESS_RULES.has(current.rule) && runRef.current.status === 'running' && (runRef.current.metrics.progress ?? 0) > 0) {
      try {
        await save('abandoned')
      }
      catch {
        // The attempt is lost, but leaving still works.
      }
    }
    goTo(to)
  }

  function resume() {
    const stage = stageRef.current
    stage?.setPaused(false)
    if (runRef.current.status === 'running' || getChallenge(challengeId)?.rule === 'free') {
      startEngine()
      setPhase('running')
      return
    }
    // Paused in the countdown: count again from the top, so the player has time to get their thumbs back.
    if (stage && countdownRef.current)
      setCount(countdownRef.current.begin(stage.tickCount))
    setPhase('countdown')
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const current = getChallenge(challengeId)
    if (!canvas || !current)
      return
    let disposed = false
    let stage: DriveStage | null = null
    let unbind = () => {}
    let offer: ReturnType<typeof setTimeout> | undefined
    const free = current.rule === 'free'
    const countdown = new TickCountdown(PHYSICS_V1.tickHz)
    countdownRef.current = countdown
    savingRef.current = false

    /** The run is over: show the crash or the jump again if there was one, and go to the result. */
    const finish = async () => {
      stage!.setRunning(false)
      const footage = stage!.footage()
      const saved = save()
      const { reducedMotion } = usePrefs.getState().prefs
      if (footage && !reducedMotion && worthAFilm(current.rule, footage.moment, stage!.kept))
        await watch()
      setPhase('saving')
      const id = await saved
      if (id && !disposed)
        goTo(`/results/${id}`, { replace: true })
    }

    const open = async () => {
      await usePrefs.getState().load()
      const car = await getCar(carId)
      if (!car || disposed) {
        if (!car)
          setProblems(['That car is not in your garage any more.'])
        return
      }
      carRef.current = car
      const settings = usePrefs.getState().prefs
      const { DriveStage: Stage } = await import('@/lib/engine/drive-stage')
      const result = await Stage.create(canvas, {
        car,
        environment: ENVIRONMENTS[current.environmentId]!,
        challenge: current,
        steeringHelp: settings.steeringHelp,
        cameraMode: settings.camera,
        effects: !settings.reducedMotion,
        lowQuality: drawSimply(settings),
      })
      if (disposed) {
        if (result.ok)
          result.stage.dispose()
        return
      }
      if (!result.ok) {
        setProblems(result.problems.map(problem => problem.message))
        return
      }
      stage = result.stage
      stageRef.current = stage
      if (import.meta.env.DEV)
        (window as unknown as { __stage?: DriveStage }).__stage = stage
      startedRef.current = Date.now()
      runRef.current = initialRun()
      stage.setRunning(false)
      stage.setCameraLocked(settings.cameraLocked)
      unbind = bindKeyboard(stage.input, (code) => {
        if (code === 'KeyR')
          reset()
        if (code === 'Escape' || code === 'KeyP')
          pauseNow()
      })

      let shown = 0
      stage.onFrame = (snapshot) => {
        engineRef.current?.update(snapshot.speed, snapshot.command.throttle)
        const now = performance.now()
        if (now - shown <= HUD_EVERY)
          return
        shown = now
        const run = runRef.current
        const time = run.startTick === null ? 0 : ((run.endTick ?? stage!.tickCount) - run.startTick) / PHYSICS_V1.tickHz
        setHud({ time, speed: Math.abs(snapshot.forwardSpeed), lines: runReadout(current, run, { place: stage!.standing(run), kept: stage!.kept, time }) })
        if (settings.showFrameRate) {
          const { fps, calls, triangles } = stage!.performance
          setFrameRate(`${fps.toFixed(0)} fps · ${calls} draws · ${Math.round(triangles / 1000)}k triangles`)
        }
      }
      stage.onBackground = () => pauseNow()
      stage.onLost = () => setProblems(['The phone stopped the graphics. Go back and start again.'])
      stage.onImpact = (strength) => {
        play('bump', Math.min(1, strength / 6))
        buzz(strength > 4 ? 'heavy' : 'medium')
      }
      stage.onBreak = (pieces) => {
        play('smash')
        buzz('heavy')
        setNotice(pieces === 1 ? 'A piece came off!' : `${pieces} pieces came off!`)
        clearTimeout(offer)
        if (free)
          setCanWatch(true)
        offer = setTimeout(() => {
          setNotice(null)
          setCanWatch(false)
        }, OFFER_FOR)
      }
      stopMusic()
      /** The go signal: the run starts on this tick and the next one is its first. */
      const go = () => {
        startEngine()
        usePrefs.getState().update({ tutorialSeen: [...new Set([...usePrefs.getState().prefs.tutorialSeen, 'drive-hint'])] })
        runRef.current = startRun(runRef.current, stage!.tickCount)
        recorderRef.current = new ReplayRecorder(stage!.vehicle.wheels.length, PHYSICS_V1.tickHz, stage!.rivals)
        recorderRef.current.event({ t: 0, kind: 'start' })
        stage!.go()
        setPhase('running')
      }
      stage.onTick = (snapshot, tick, frame) => {
        // The countdown runs on the simulation's ticks, so it stops while the stage is paused.
        const beat = countdown.step(tick)
        if (beat !== null) {
          setCount(beat)
          play(beat === 0 ? 'go' : 'count')
          if (beat === 0)
            go()
          return
        }
        const before = runRef.current
        if (before.status !== 'running')
          return
        const run = stage!.advanceRun(before)
        runRef.current = run
        stage!.pointAhead(run)
        const time = (tick - (run.startTick ?? tick)) / PHYSICS_V1.tickHz
        const recorder = recorderRef.current
        if (recorder) {
          if (run.nextCheckpoint > before.nextCheckpoint)
            recorder.event({ t: time, kind: 'checkpoint', value: run.nextCheckpoint })
          const [player, ...rivals] = frame.cars
          recorder.record(tick, time, snapshot, {
            clumps: player!.clumps,
            rivals: rivals.map(({ position, rotation, wheels }) => ({ position, rotation, wheels: wheels.map(wheel => wheel ?? { steerAngle: 0, spin: 0, local: [0, 0, 0] }) })),
            loose: frame.loose,
          })
        }
        if (run.status !== 'running')
          void finish().catch(() => setProblems(['The result could not be saved. Check your device storage and try again.']))
      }
      stage.start()
      if (free) {
        // Free drive has no countdown and nothing to finish: go straight in.
        stage.setRunning(true)
        setPhase('running')
        startEngine()
        return
      }
      setPhase('countdown')
      setCount(countdown.begin(stage.tickCount))
    }
    open().catch(() => {
      if (!disposed)
        setProblems(['This place could not be loaded. Check there is space on your phone, then try again.'])
    })

    return () => {
      disposed = true
      clearTimeout(offer)
      quiet()
      countdownRef.current = null
      unbind()
      stage?.dispose()
      stageRef.current = null
    }
    // A new attempt rebuilds the whole stage, so nothing carries over from the last one.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the helpers it wires into the stage (save, reset, pauseNow, startEngine) read only refs, setters and challengeId; listing them would rebuild the stage on every render
  }, [challengeId, carId, attempt, navigate])

  return {
    phase,
    count,
    hud,
    problems,
    notice,
    shot,
    frameRate,
    /** The offer to see a crash again, in free drive. */
    canWatch,
    stage: stageRef,
    run: runRef,
    pause: pauseNow,
    resume,
    reset,
    leave,
    restart: () => {
      setPhase('loading')
      setNotice(null)
      setAttempt(value => value + 1)
    },
    skipFilm: () => stageRef.current?.endFilm(),
    watchCrash: () => {
      setCanWatch(false)
      void watch().then(() => {
        startEngine()
        setPhase('running')
      })
    },
  }
}
