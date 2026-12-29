import type { CarSnapshot, ChallengeDefinition, ProgressRecord, RunRecord } from '@ld/brick-car-core'
import { comparisonText, describeBuildChange, formatPrimary, formatSpeed, getChallenge, greatRunText, isGreatRun, ordinal, runSignature, settingsSignature } from '@ld/brick-car-core'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { play } from '@/lib/audio/sounds'
import { buzzSuccess } from '@/lib/feedback'
import { getProgress, getRun, getSnapshot, listRuns } from '@/lib/storage/db'
import { getReplay } from '@/lib/storage/replays'

const END_TEXT: Record<string, string> = {
  'fell': 'The car fell off the course.',
  'out-of-bounds': 'The car left the course.',
  'upside-down': 'The car was upside down for too long.',
  'overshoot': 'The car rolled past the end of the box.',
  'crashed': 'The car landed upside down.',
  'time': 'Time ran out.',
  'abandoned': 'You left before the end.',
}

const PRACTICE_TEXT: Record<string, string> = {
  'reset': 'you used reset',
  'wall': 'the car touched a wall',
  'entry-speed': 'the entry speed was off target',
  'lane': 'the car left the lane',
  'brake-in-test': 'the brakes were used in the test',
  'reverse': 'the car went backwards',
}

/**
 * The finished run before this one on the same course and settings. A run saved since the progress record kept track
 * names it, so that is one read; an older run is found the slow way, by reading every run.
 */
async function previousRun(run: RunRecord, definition: ChallengeDefinition): Promise<RunRecord | null> {
  if (run.previousRunId !== undefined)
    return run.previousRunId === null ? null : getRun(run.previousRunId)
  const signature = runSignature(run, definition.power)
  const all = await listRuns()
  return all.find(other => other.id !== run.id && other.status === 'finished' && other.endedAt < run.endedAt && runSignature(other, definition.power) === signature) ?? null
}

function CarPicture({ snapshot }: { snapshot: CarSnapshot }) {
  const url = useCarThumbnail(snapshot.car, 420, 260)
  return url ? <img src={url} alt={snapshot.car.name} className="h-full w-full object-contain" /> : null
}

export default function ResultsPage() {
  const { runId = '' } = useParams()
  const [data, setData] = useState<{ run: RunRecord, definition: ChallengeDefinition, snapshot: CarSnapshot | null, previous: RunRecord | null, progress: ProgressRecord | null, replay: boolean } | 'missing' | null>(null)
  const [details, setDetails] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const run = await getRun(runId)
      const definition = run ? getChallenge(run.challengeId) : undefined
      if (!run || !definition) {
        if (!cancelled)
          setData('missing')
        return
      }
      const signature = runSignature(run, definition.power)
      const loaded = {
        run,
        definition,
        snapshot: await getSnapshot(run.carSnapshotId),
        previous: await previousRun(run, definition),
        progress: await getProgress(signature),
        replay: run.replayId ? Boolean(await getReplay(run.replayId)) : false,
      }
      if (cancelled)
        return
      if (run.status === 'finished') {
        play('finish')
        buzzSuccess()
      }
      setData(loaded)
    })().catch(() => {
      if (!cancelled)
        setData('missing')
    })
    return () => {
      cancelled = true
    }
  }, [runId])

  if (data === 'missing') {
    return (
      <div className="grid h-full place-items-center">
        <div className="panel flex max-w-sm flex-col items-center gap-3 p-6 text-center">
          <h1 className="text-xl">That result is not here</h1>
          <p className="font-semibold">It is not saved on this device any more. Your cars are still in the garage.</p>
          <Link to="/" className="btn-go">Back to the garage</Link>
        </div>
      </div>
    )
  }
  if (!data)
    return <div className="grid h-full place-items-center"><div className="panel p-6 font-display text-xl">Loading…</div></div>

  const { run, definition, snapshot, previous, progress, replay } = data
  const finished = run.status === 'finished'
  const value = run.metrics[definition.primary.metric]
  const personalBest = finished && progress?.bestRunId === run.id
  const great = finished && value !== undefined && isGreatRun(definition, value)
  const display = formatPrimary(definition.primary, value)
  const progress01 = run.metrics.progress
  const previousValue = previous?.metrics[definition.primary.metric]
  const changes = previous ? describeBuildChange(run.build, previous.build) : []
  const sameSettings = previous ? settingsSignature(definition, run.settings) === settingsSignature(definition, previous.settings) : true
  const { place, kept } = run.metrics
  const field = (definition.race?.rivals.length ?? 0) + 1
  const practice = finished && run.practiceReasons.length > 0

  return (
    <main className="studs-bg flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader title={finished ? `${definition.name} complete` : 'Run ended'} back="/" />
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 px-3 pb-3">
        <div className="panel grid min-h-0 place-items-center p-2">{snapshot ? <CarPicture snapshot={snapshot} /> : <span className="opacity-60">{run.carName}</span>}</div>
        <div className="panel flex min-h-0 flex-col items-center justify-center gap-2 overflow-y-auto p-3 text-center">
          {finished && (
            <div className="rounded-lg bg-primary px-4 py-1 font-display text-xl text-primary-content">
              {personalBest ? 'Personal best' : great ? 'Great run' : 'Finished'}
            </div>
          )}
          {finished && place !== undefined && <div className="font-display text-3xl text-accent">{place === 1 ? 'You won!' : `${ordinal(place)} of ${field}`}</div>}
          {!finished && <div className="font-display text-2xl">Try again</div>}
          <div className="font-display text-5xl tabular-nums">{finished ? display : '—'}</div>
          {!finished && <div className="text-lg font-bold">{END_TEXT[run.endReason ?? ''] ?? 'The run ended before the finish.'}</div>}
          {practice && <div className="text-base font-bold text-warning">{`Practice result: ${run.practiceReasons.map(reason => PRACTICE_TEXT[reason] ?? reason).join(', ')}. It is not a personal best.`}</div>}
          {!finished && progress01 !== undefined && <div className="text-lg font-extrabold">{`You got ${Math.round(progress01 * 100)}% of the way`}</div>}
          {finished && previous && previousValue !== undefined && value !== undefined && sameSettings && (
            <div className="rounded-lg bg-secondary px-3 py-1 text-lg font-extrabold text-secondary-content">{comparisonText(definition, value, previousValue)}</div>
          )}
          {finished && !previous && <div className="text-base font-bold opacity-80">First time on this course</div>}
          {kept !== undefined && kept < 100 && <div className="text-base font-bold opacity-90">{`${kept}% of the car was still in one piece`}</div>}
          {great && !personalBest && <div className="text-sm font-bold opacity-80">{greatRunText(definition)}</div>}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3 px-3 pb-3">
        <Link to={`/run/${run.challengeId}?car=${run.carId}`} className="btn-go">Drive again »</Link>
        <Link to={`/build/${run.carId}`} className="btn-nav">Change car</Link>
        {replay
          ? <Link to={`/replay/${run.id}`} className="btn-nav">Watch replay</Link>
          : <span className="btn-nav opacity-60" aria-disabled="true">Replay not kept</span>}
        <button type="button" className="btn-nav" aria-expanded={details} onClick={() => setDetails(!details)}>Details</button>
        <Link to="/" className="btn-nav">Garage</Link>
      </div>
      {details && (
        <div className="panel mx-3 mb-3 overflow-x-auto p-3">
          <table className="w-full text-left text-base font-bold">
            <thead>
              <tr>
                <th>Measure</th>
                <th>This run</th>
                <th>Previous</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{definition.primary.label}</td>
                <td>{finished ? display : 'Not measured'}</td>
                <td>{previousValue === undefined ? '—' : formatPrimary(definition.primary, previousValue)}</td>
              </tr>
              <tr>
                <td>Peak speed</td>
                <td>{formatSpeed(run.peakSpeed)}</td>
                <td>{previous ? formatSpeed(previous.peakSpeed) : '—'}</td>
              </tr>
              <tr>
                <td>Resets</td>
                <td>{run.resets}</td>
                <td>{previous ? previous.resets : '—'}</td>
              </tr>
              <tr>
                <td>Car</td>
                <td>
                  {run.build.partCount}
                  {' '}
                  pieces,
                  {' '}
                  {run.build.mass.toFixed(2)}
                  {' '}
                  kg
                </td>
                <td>{previous ? `${previous.build.partCount} pieces, ${previous.build.mass.toFixed(2)} kg` : '—'}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-sm font-semibold opacity-80">
            Same course · Steering help
            {' '}
            {run.settings.steeringHelp ? 'on' : 'off'}
            {changes.length > 0 ? ` · Build changed: ${changes.join(', ')}` : ''}
          </p>
        </div>
      )}
    </main>
  )
}
