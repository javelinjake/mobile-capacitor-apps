import type { CarDocument, RunState } from '@ld/brick-car-core'
import type { EngineSound } from '@/lib/audio/engine-sound'
import type { DriveStage } from '@/lib/engine/drive-stage'
import { compileVehicle, endRun, entrySpeedTarget, formatSpeed, getChallenge, getDefinition, initialRun, isWheelspin, PHYSICS_V1, planReset, ReplayRecorder, startRun, stepRun } from '@ld/brick-car-core'
import { useAppState } from '@ld/native/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Modal } from '@/components/Modal'
import { TouchControls } from '@/features/drive/TouchControls'
import { createEngineSound } from '@/lib/audio/engine-sound'
import { play, stopMusic } from '@/lib/audio/sounds'
import { TickCountdown } from '@/lib/countdown'
import { ENVIRONMENTS } from '@/lib/environments'
import { buzz } from '@/lib/feedback'
import { bindKeyboard } from '@/lib/input/drive-input'
import { saveRun } from '@/lib/run-session'
import { getCar } from '@/lib/storage/db'
import { usePrefs } from '@/stores/prefs.store'

type Phase = 'loading' | 'countdown' | 'running' | 'paused' | 'saving'

interface Hud {
  time: number
  speed: number
  score: number | null
  gate: string | null
}

const PROGRESS_RULES = new Set(['mud', 'climb'])

/**
 * One attempt at a challenge: the countdown, the run itself, reset and pause, and what happens when it ends. All the
 * rules are the pure functions in the rules package; this page feeds them what the simulation reports each tick.
 */
export default function RunPage() {
  const { challengeId = '' } = useParams()
  const [params] = useSearchParams()
  const carId = params.get('car') ?? ''
  const navigate = useNavigate()
  const prefs = usePrefs(state => state.prefs)
  const canvasRef = useRef<HTMLCanvasElement>(null)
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
  const [hud, setHud] = useState<Hud>({ time: 0, speed: 0, score: null, gate: null })
  const { onPause } = useAppState()
  const definition = getChallenge(challengeId)

  function pauseNow() {
    stageRef.current?.setPaused(true)
    engineRef.current?.stop()
    engineRef.current = null
    setPhase(current => (current === 'running' || current === 'countdown' ? 'paused' : current))
  }

  useEffect(() => onPause(() => {
    if (stageRef.current)
      pauseNow()
  }), [onPause])

  /** Save the run as it stands and go to its results. Used when a run ends and when a progress run is left early. */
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

  function startEngine() {
    const { effectsVolume, muted } = usePrefs.getState().prefs
    engineRef.current?.stop()
    engineRef.current = muted ? null : createEngineSound(effectsVolume)
  }

  /** Back on the wheels: at the last gate in a scored run (which makes it practice), at the start in free drive. */
  function doReset() {
    const active = stageRef.current
    const current = getChallenge(challengeId)
    const plan = active && current ? planReset(current, runRef.current) : null
    if (!active || !current || !plan)
      return
    if (plan.scored)
      recorderRef.current?.event({ t: ((active.tickCount - (runRef.current.startTick ?? 0)) / PHYSICS_V1.tickHz), kind: 'reset' })
    runRef.current = plan.run
    active.resetOnGround(plan.point.ground, plan.point.yaw, plan.point.pitch)
    active.setMotor(current.power === 'powered' && runRef.current.scratch.cut !== 1)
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
    void navigate(to)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const current = getChallenge(challengeId)
    if (!canvas || !current)
      return
    let disposed = false
    let stage: DriveStage | null = null
    let unbind = () => {}
    let cutApplied = false
    const countdown = new TickCountdown(PHYSICS_V1.tickHz)
    countdownRef.current = countdown
    savingRef.current = false

    void (async () => {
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
        spawn: current.start,
        steeringHelp: settings.steeringHelp,
        motor: current.power === 'powered',
        cameraMode: settings.camera,
        effects: !settings.reducedMotion,
        lowQuality: settings.reducedMotion,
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
          doReset()
        if (code === 'Escape' || code === 'KeyP')
          pauseNow()
      })

      const cue = entrySpeedTarget(current)
      let shown = 0
      stage.onFrame = (snapshot) => {
        const now = performance.now()
        if (now - shown <= 100)
          return
        shown = now
        const run = runRef.current
        const checkpoints = current.checkpoints.length
        setHud({
          time: run.startTick === null ? 0 : ((run.endTick ?? stage!.tickCount) - run.startTick) / PHYSICS_V1.tickHz,
          speed: Math.abs(snapshot.forwardSpeed),
          score: current.rule === 'drift' ? (run.scratch.score ?? 0) : null,
          gate: checkpoints > 0 && run.status === 'running' ? `${Math.min(run.nextCheckpoint, checkpoints)}/${checkpoints}` : null,
        })
        void cue
        engineRef.current?.update(snapshot.speed, snapshot.command.throttle)
      }
      stage.onBackground = () => pauseNow()
      stage.onImpact = (strength) => {
        play('bump', Math.min(1, strength / 6))
        buzz(strength > 4 ? 'heavy' : 'medium')
      }
      stopMusic()
      /** The go signal: the run starts on this tick and the next one is its first. */
      const go = () => {
        startEngine()
        usePrefs.getState().update({ tutorialSeen: [...new Set([...usePrefs.getState().prefs.tutorialSeen, 'drive-hint'])] })
        runRef.current = startRun(runRef.current, stage!.tickCount)
        recorderRef.current = new ReplayRecorder(stage!.vehicle.wheels.length, PHYSICS_V1.tickHz)
        recorderRef.current.event({ t: 0, kind: 'start' })
        stage!.setRunning(true)
        setPhase('running')
      }
      stage.onTick = (snapshot, tick) => {
        // The countdown runs on the simulation's ticks, so it stops while the stage is paused.
        const shown = countdown.step(tick)
        if (shown !== null) {
          setCount(shown)
          play(shown === 0 ? 'go' : 'count')
          if (shown === 0)
            go()
          return
        }
        if (runRef.current.status !== 'running')
          return
        const before = runRef.current.nextCheckpoint
        runRef.current = stepRun(runRef.current, {
          tick,
          position: snapshot.position,
          forwardSpeed: snapshot.forwardSpeed,
          speed: snapshot.speed,
          brake: snapshot.command.brake,
          throttle: snapshot.command.throttle,
          lateralSpeed: snapshot.lateralSpeed,
          hitSolid: snapshot.hitSolid,
          groundedWheels: snapshot.groundedWheels,
          wheelCount: stage!.vehicle.wheels.length,
          upsideDown: snapshot.upsideDown,
          wheelspin: isWheelspin(PHYSICS_V1, snapshot.wheels.some(wheel => wheel.sliding), snapshot.speed),
        }, current, PHYSICS_V1.tickHz)
        const time = (tick - (runRef.current.startTick ?? tick)) / PHYSICS_V1.tickHz
        const recorder = recorderRef.current
        if (recorder) {
          if (runRef.current.nextCheckpoint > before)
            recorder.event({ t: time, kind: 'checkpoint', value: runRef.current.nextCheckpoint })
          recorder.record(tick, time, snapshot)
        }
        // The coast test cuts the motor the moment the first gate is crossed.
        if (runRef.current.scratch.cut === 1 && !cutApplied) {
          cutApplied = true
          stage!.setMotor(false)
        }
        if (runRef.current.status !== 'running') {
          setPhase('saving')
          stage!.setRunning(false)
          void save().then((id) => {
            if (id && !disposed)
              void navigate(`/results/${id}`, { replace: true })
          }, () => setProblems(['The result could not be saved. Check your device storage and try again.']))
        }
      }
      stage.start()
      if (current.rule === 'free') {
        // Free drive has no countdown and nothing to finish: go straight in.
        stage.setRunning(true)
        setPhase('running')
        startEngine()
        return
      }
      setPhase('countdown')
      setCount(countdown.begin(stage.tickCount))
    })()

    return () => {
      disposed = true
      engineRef.current?.stop()
      engineRef.current = null
      countdownRef.current = null
      unbind()
      stage?.dispose()
      stageRef.current = null
    }
    // A new attempt rebuilds the whole stage, so nothing carries over from the last one.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the helpers it wires into the stage (save, doReset, pauseNow, startEngine) read only refs, setters and challengeId; listing them would rebuild the stage on every render
  }, [challengeId, carId, attempt, navigate])

  if (!definition)
    return <div className="grid h-full place-items-center"><Link to="/" className="btn-go">Back to the garage</Link></div>

  const cycleCamera = () => {
    const order = ['chase', 'close', 'high', 'smart'] as const
    const next = order[(order.indexOf(prefs.camera) + 1) % order.length]!
    usePrefs.getState().update({ camera: next })
    stageRef.current?.setCameraMode(next)
  }
  const toggleLock = () => {
    usePrefs.getState().update({ cameraLocked: !prefs.cameraLocked })
    stageRef.current?.setCameraLocked(!prefs.cameraLocked)
  }
  const free = definition.rule === 'free'
  const cue = entrySpeedTarget(definition)
  const beforeLine = cue && runRef.current.scratch.entered !== 1 && runRef.current.scratch.cut !== 1
  const inBand = cue ? Math.abs(hud.speed - cue.target) <= cue.target * cue.tolerance : false
  const restart = () => {
    setPhase('loading')
    setAttempt(value => value + 1)
  }
  const resume = () => {
    const stage = stageRef.current
    stage?.setPaused(false)
    if (runRef.current.status === 'running' || free) {
      startEngine()
      setPhase('running')
      return
    }
    // Paused in the countdown: count again from the top, so the player has time to get their thumbs back.
    if (stage && countdownRef.current)
      setCount(countdownRef.current.begin(stage.tickCount))
    setPhase('countdown')
  }

  return (
    // The whole driving screen is `touch-none`: thumbs held on the controls must never pinch-zoom or pan the page.
    <main className="relative h-full w-full touch-none overflow-hidden bg-base-300">
      <canvas ref={canvasRef} role="img" aria-label={`Your car on ${definition.name}`} className="absolute inset-0 h-full w-full touch-none" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3" style={{ paddingTop: 'max(0.75rem, var(--safe-top))', paddingLeft: 'max(0.75rem, var(--safe-left))', paddingRight: 'max(0.75rem, var(--safe-right))' }}>
        <button type="button" className="btn-nav" onClick={pauseNow} aria-label="Pause">Pause</button>
        <div className="panel flex flex-col items-center px-5 py-1">
          <div className="font-display text-xs opacity-80">{definition.name}</div>
          {!free && <div className="font-display text-3xl tabular-nums">{hud.time.toFixed(1)}</div>}
          <div className="text-sm font-bold">{formatSpeed(hud.speed)}</div>
          {hud.score !== null && <div className="font-display text-sm text-accent">{`Slide score ${hud.score.toFixed(0)}`}</div>}
          {cue && beforeLine && (
            <div className={`rounded px-2 text-xs font-extrabold ${inBand ? 'bg-success text-success-content' : 'bg-warning text-warning-content'}`} role="status">
              {`Aim for ${cue.target.toFixed(1)} m/s ${inBand ? '✓' : ''}`}
            </div>
          )}
          {hud.gate && <div className="text-xs font-bold opacity-80">{`Gates ${hud.gate}`}</div>}
        </div>
        <div className="flex flex-col items-end gap-1">
          <button type="button" className="btn-nav" onClick={doReset}>Reset</button>
          <button type="button" className="btn-nav !min-h-9 !px-3 !text-xs" onClick={cycleCamera} aria-label={`Camera: ${prefs.camera}`}>{`Cam: ${prefs.camera}`}</button>
          <button type="button" className="btn-nav !min-h-9 !px-3 !text-xs" aria-pressed={prefs.cameraLocked} onClick={toggleLock}>{prefs.cameraLocked ? 'Camera locked' : 'Lock camera'}</button>
        </div>
      </div>

      {stageRef.current && phase !== 'loading' && (
        <TouchControls input={stageRef.current.input} motor={definition.power === 'powered'} leftHanded={prefs.leftHanded} />
      )}

      {phase === 'countdown' && !prefs.tutorialSeen.includes('drive-hint') && (
        <div className="panel pointer-events-none absolute inset-x-0 top-24 mx-auto w-fit max-w-md px-4 py-2 text-center text-base font-bold" role="status">
          Hold the arrows to steer. Hold Go to drive and Brake to stop.
        </div>
      )}

      {phase === 'countdown' && !free && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-live="assertive">
          <div className="font-display text-9xl text-white drop-shadow-[0_6px_0_rgba(0,0,0,0.4)]">{count > 0 ? count : 'Go!'}</div>
        </div>
      )}

      {phase === 'paused' && (
        <Modal
          title="Paused"
          onClose={resume}
          actions={(
            <>
              <button type="button" className="btn-go" data-autofocus onClick={resume}>Resume</button>
              <button type="button" className="btn-nav" onClick={restart}>Restart</button>
              <button type="button" className="btn-nav" onClick={() => void leave(`/build/${carId}`)}>Change car</button>
              <button type="button" className="btn-nav" onClick={() => void leave('/')}>Garage</button>
            </>
          )}
        />
      )}

      {problems.length > 0 && (
        <Modal title="Can't drive" actions={<Link to={carId ? `/build/${carId}` : '/'} className="btn-go">Back</Link>}>
          <ul className="list-disc pl-5">{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
        </Modal>
      )}
    </main>
  )
}
