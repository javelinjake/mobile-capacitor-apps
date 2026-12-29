import type { ReplayCamera, ReplayStage } from '@/lib/engine/replay-stage'
import { formatRunClock, getChallenge } from '@ld/brick-car-core'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ENVIRONMENTS } from '@/lib/environments'
import { drawSimply } from '@/lib/graphics'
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
  const [filming, setFilming] = useState(false)
  const [hasFilm, setHasFilm] = useState(false)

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
      // Places and challenges change. A run from before would be driving through walls that were not there then.
      if (disposed || !run || !replay || !snapshot || !definition || !canvas || definition.version !== run.challengeVersion) {
        if (!disposed)
          setState('missing')
        return
      }
      const { ReplayStage: Stage } = await import('@/lib/engine/replay-stage')
      stage = await Stage.create(canvas, snapshot.car, ENVIRONMENTS[definition.environmentId]!, replay, { lowQuality: drawSimply(usePrefs.getState().prefs) })
      if (disposed) {
        stage?.dispose()
        return
      }
      if (!stage) {
        setState('missing')
        return
      }
      stage.onFilm = setFilming
      setHasFilm(replay.moment !== null)
      stage.reducedMotion = usePrefs.getState().prefs.reducedMotion
      stage.onTime = (value) => {
        setTime(value)
        // The stage stops itself at the end, so the button turns back to Play.
        setPlaying(stage!.playing)
      }
      stageRef.current = stage
      if (import.meta.env.DEV)
        (window as unknown as { __replay?: ReplayStage }).__replay = stage
      setTitle(definition.name)
      setDuration(replay.duration)
      setState('ready')
      stage.start()
    })().catch(() => {
      if (!disposed)
        setState('missing')
    })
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
            {hasFilm && (
              <button type="button" className="btn-nav !min-h-10 !px-3 !text-xs" aria-pressed={filming} onClick={() => filming ? stageRef.current?.stopFilm() : stageRef.current?.playFilm()}>
                {filming ? 'Stop slow motion' : 'Slow motion'}
              </button>
            )}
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
                className="btn-nav !min-h-10 !px-3 !text-xs"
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
                className="btn-nav !min-h-10 !px-3 !text-sm"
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

      {state === 'loading' && <div className="absolute inset-0 grid place-items-center bg-base-300" role="status"><span className="loading loading-spinner loading-lg" aria-label="Loading the replay" /></div>}

      {state === 'missing' && (
        <div className="absolute inset-0 grid place-items-center bg-base-300/80">
          <div className="panel flex max-w-sm flex-col items-center gap-3 p-6 text-center">
            <h2 className="text-xl">No replay for this run</h2>
            <p className="font-semibold">It was cleared to make space, or the place has changed since. The result itself is still saved.</p>
            <Link to={`/results/${runId}`} className="btn-go">Back to results</Link>
          </div>
        </div>
      )}
    </main>
  )
}
