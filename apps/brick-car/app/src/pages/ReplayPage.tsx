import type { ReplayCamera, ReplayStage } from '@/lib/engine/replay-stage'
import { formatRunClock, getChallenge } from '@ld/brick-car-core'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ENVIRONMENTS } from '@/lib/environments'
import { getRun, getSnapshot } from '@/lib/storage/db'
import { getReplay } from '@/lib/storage/replays'
import { usePrefs } from '@/stores/prefs.store'

const CAMERAS: Array<{ id: ReplayCamera, label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'chase', label: 'Chase' },
  { id: 'side', label: 'Side' },
  { id: 'low', label: 'Low' },
  { id: 'top', label: 'Top' },
]

/** Watch a run again. It plays the recorded run with the exact car it used, at half or full speed, from any camera. */
export default function ReplayPage() {
  const { runId = '' } = useParams()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<ReplayStage | null>(null)
  const reduced = usePrefs(state => state.prefs.reducedMotion)
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading')
  const [title, setTitle] = useState('')
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [rate, setRate] = useState(1)
  const [camera, setCamera] = useState<ReplayCamera>('auto')

  useEffect(() => {
    let disposed = false
    let stage: ReplayStage | null = null
    void (async () => {
      await usePrefs.getState().load()
      const run = await getRun(runId)
      const replay = run?.replayId ? await getReplay(run.replayId) : null
      const snapshot = run ? await getSnapshot(run.carSnapshotId) : null
      const definition = run ? getChallenge(run.challengeId) : null
      const canvas = canvasRef.current
      if (disposed || !run || !replay || !snapshot || !definition || !canvas) {
        if (!disposed)
          setState('missing')
        return
      }
      const { ReplayStage: Stage } = await import('@/lib/engine/replay-stage')
      stage = Stage.create(canvas, snapshot.car, ENVIRONMENTS[definition.environmentId]!, replay)
      if (!stage || disposed) {
        stage?.dispose()
        setState('missing')
        return
      }
      stage.reducedMotion = usePrefs.getState().prefs.reducedMotion
      stage.onTime = (value) => {
        setTime(value)
        // The stage stops itself at the end, so the button turns back to Play.
        setPlaying(stage!.playing)
      }
      stageRef.current = stage
      if (import.meta.env.DEV)
        (window as unknown as { __replay?: ReplayStage }).__replay = stage
      setTitle(definition.name.replace(/^(Kitchen|Garden) /, ''))
      setDuration(replay.duration)
      setState('ready')
      stage.start()
    })()
    return () => {
      disposed = true
      stage?.dispose()
      stageRef.current = null
    }
  }, [runId])

  useEffect(() => {
    if (stageRef.current)
      stageRef.current.reducedMotion = reduced
  }, [reduced, state])

  const toggle = () => {
    const stage = stageRef.current
    if (!stage)
      return
    if (!stage.playing && stage.time >= stage.duration)
      stage.restart()
    else
      stage.playing = !stage.playing
    setPlaying(stage.playing)
  }

  return (
    <main className="relative h-full w-full overflow-hidden bg-base-300">
      <canvas ref={canvasRef} role="img" aria-label={title ? `Replay of ${title}` : 'Replay'} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3" style={{ paddingTop: 'max(0.75rem, var(--safe-top))', paddingLeft: 'max(0.75rem, var(--safe-left))', paddingRight: 'max(0.75rem, var(--safe-right))' }}>
        <h1 className="panel px-4 py-1.5 text-xl">{`Replay ${title}`}</h1>
        <Link to={`/results/${runId}`} className="btn-go !min-h-11 !px-4 !text-base">Back to results »</Link>
      </div>

      {state === 'ready' && (
        <>
          <div className="absolute right-3 flex gap-1" style={{ bottom: 'calc(5rem + var(--safe-bottom))', right: 'max(0.75rem, var(--safe-right))' }} role="radiogroup" aria-label="Camera">
            {CAMERAS.map(item => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={camera === item.id}
                onClick={() => {
                  setCamera(item.id)
                  if (stageRef.current)
                    stageRef.current.camera = item.id
                }}
                className={`btn-nav !min-h-10 !px-3 !text-xs ${camera === item.id ? '!bg-secondary !text-secondary-content' : ''}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="panel absolute inset-x-3 flex items-center gap-2 p-2" style={{ bottom: 'max(0.75rem, var(--safe-bottom))', left: 'max(0.75rem, var(--safe-left))', right: 'max(0.75rem, var(--safe-right))' }}>
            <button type="button" className="btn-go !min-h-11 !px-4 !text-base" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? 'Pause' : 'Play'}</button>
            <button
              type="button"
              className="btn-nav !min-h-11 !px-3 !text-sm"
              onClick={() => {
                stageRef.current?.restart()
                setPlaying(true)
              }}
            >
              Restart
            </button>
            <span className="text-sm font-extrabold tabular-nums">{`${formatRunClock(time)} / ${formatRunClock(duration)}`}</span>
            <input
              type="range"
              className="range range-secondary range-sm flex-1"
              min={0}
              max={Math.max(duration, 0.01)}
              step={0.01}
              value={Math.min(time, duration)}
              aria-label="Position in the replay"
              onChange={(event) => {
                stageRef.current?.seek(Number(event.target.value))
                setTime(Number(event.target.value))
              }}
            />
            {[0.5, 1].map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={rate === value}
                className={`btn-nav !min-h-10 !px-3 !text-sm ${rate === value ? '!bg-secondary !text-secondary-content' : ''}`}
                onClick={() => {
                  setRate(value)
                  if (stageRef.current)
                    stageRef.current.rate = value
                }}
              >
                {`${value}×`}
              </button>
            ))}
          </div>
        </>
      )}

      {state === 'missing' && (
        <div className="absolute inset-0 grid place-items-center bg-base-300/80">
          <div className="panel flex max-w-sm flex-col items-center gap-3 p-6 text-center">
            <h2 className="text-xl">Replay not kept</h2>
            <p className="font-semibold">The picture of this run was cleared to make space. The result itself is still saved.</p>
            <Link to={`/results/${runId}`} className="btn-go">Back to results</Link>
          </div>
        </div>
      )}
    </main>
  )
}
