import type { ReplayScene } from './from-report'
import { useMemo } from 'react'
import { replaysOf } from './from-report'
import { sampleReport } from './sample-report'

const FINISH_WORDS = { goal: 'Goal', save: 'Save', miss: 'Miss' } as const

// The replay lab's made-up match: each chance of its report, drawn from its saved descriptor as a real report would be.
export function SampleMatch({ seed, current, onScene }: { seed: string, current: ReplayScene | null, onScene: (scene: ReplayScene) => void }) {
  const report = useMemo(() => sampleReport(seed || 'lab'), [seed])
  const replays = useMemo(() => replaysOf(report), [report])
  return (
    <details className="pp-inspector">
      <summary>
        A sample match from its report:
        {' '}
        {report.ours.name}
        {' '}
        {report.score[0]}
        –
        {report.score[1]}
        {' '}
        {report.theirs.name}
      </summary>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Select a chance from the sample match">
        {replays.map(({ moment, scene }) => (
          <button
            key={moment.id}
            type="button"
            className="btn"
            aria-pressed={current?.move.minute === scene.move.minute && current.move.player === scene.move.player && current.move.id === scene.move.id}
            onClick={() => onScene(scene)}
          >
            {moment.minute}
            ′
            {' '}
            {FINISH_WORDS[moment.kind as keyof typeof FINISH_WORDS]}
            {' · '}
            {moment.replay?.family}
            {' '}
            {moment.replay?.variation}
          </button>
        ))}
      </div>
    </details>
  )
}
