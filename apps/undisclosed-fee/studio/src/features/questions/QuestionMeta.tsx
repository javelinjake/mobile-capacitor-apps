import type { Change } from './queries'
import type { QuestionView } from '@/lib/api'
import { useState } from 'react'
import { statusTone, when, words } from '@/lib/format'
import { useFacets } from './queries'

/** Status, topic, difficulty and notes: what the question is, and the person's notes on it. */
export function QuestionMeta({ view, change, busy, locked }: { view: QuestionView, change: (c: Change) => void, busy: boolean, locked: boolean }) {
  const { question } = view
  const facets = useFacets()
  const [notes, setNotes] = useState<string | null>(null)
  const template = facets.data?.templates.find(t => t.id === question.templateId)?.label ?? words(question.templateId)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`badge ${statusTone(question.status)}`}>{question.status}</span>
        {question.decidedBy ? <span className="badge badge-outline badge-info">decided by a person</span> : <span className="badge badge-outline">not yet decided</span>}
        <span className="text-base-content/60">{template}</span>
        <span className="text-base-content/40">·</span>
        <span className="text-base-content/60">{`answers are ${question.answerKind}s`}</span>
        {question.matchday ? <span className="badge badge-info badge-outline">{`matchday ${question.matchday}`}</span> : null}
        <span className="ml-auto font-mono text-xs text-base-content/40">{question.id}</span>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-base-content/60">Topic</span>
          <select className="select select-sm" value={question.topic} disabled={busy || locked} onChange={event => change({ method: 'PATCH', body: { topic: event.target.value }, done: 'Topic changed' })}>
            {(facets.data?.topics ?? [question.topic]).map(t => <option key={t} value={t}>{words(t)}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-base-content/60">Difficulty</span>
          <select className="select select-sm" value={question.difficulty ?? ''} disabled={busy || locked} onChange={event => change({ method: 'PATCH', body: { difficulty: event.target.value }, done: 'Difficulty changed' })}>
            {question.difficulty ? null : <option value="">not set</option>}
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="hard">hard</option>
          </select>
        </label>
        {view.suggestedDifficulty !== question.difficulty
          ? <span className="pb-1.5 text-sm text-warning">{`The rules would say ${view.suggestedDifficulty}.`}</span>
          : null}
        <span className="ml-auto pb-1.5 text-xs text-base-content/50">{`made ${when(question.generatedAt)}${question.checkedAt ? `, checked ${when(question.checkedAt)}` : ''}`}</span>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-base-content/60">Notes (yours, not shown to players)</span>
        <textarea
          className="textarea textarea-sm w-full"
          rows={notes !== null || question.notes ? 2 : 1}
          placeholder="Anything to remember about this question"
          disabled={locked}
          value={notes ?? question.notes ?? ''}
          onChange={event => setNotes(event.target.value)}
          onBlur={() => {
            if (notes !== null && notes.trim() !== (question.notes ?? ''))
              change({ method: 'PATCH', body: { notes: notes.trim() || null }, done: 'Notes saved' })
            setNotes(null)
          }}
        />
      </label>
    </div>
  )
}
