import { useState } from 'react'
import { useSport } from '@/hooks/useSport'
import { words } from '@/lib/format'
import { useCreateQuestion, useFacets } from './queries'

/**
 * Writes a question from scratch. It starts with no answers; the editor opens next to add them. The data never
 * rebuilds a question written by hand.
 */
export function NewQuestionForm({ onCreated }: { onCreated: (id: string) => void }) {
  const facets = useFacets()
  const create = useCreateQuestion()
  const [prompt, setPrompt] = useState('')
  const [topic, setTopic] = useState('')
  const sport = useSport()
  const [chosenKind, setAnswerKind] = useState('')
  const answerKind = chosenKind || sport.roles[0]?.id || ''
  const [difficulty, setDifficulty] = useState('medium')
  const [notes, setNotes] = useState('')
  const length = prompt.replace(/\s+/g, ' ').trim().length
  const ready = length >= 10 && length <= 140 && topic !== '' && answerKind !== ''

  return (
    <form
      className="flex max-w-2xl flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (ready)
          create.mutate({ prompt, topic, answerKind, difficulty, notes: notes.trim() || undefined }, { onSuccess: ({ id }) => onCreated(id) })
      }}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="new-prompt" className="text-sm font-medium">The question</label>
        <textarea id="new-prompt" className="textarea w-full text-lg" rows={2} autoFocus placeholder={sport.examplePrompt} value={prompt} onChange={event => setPrompt(event.target.value)} />
        <span className={`text-xs ${length > 0 && (length < 10 || length > 140) ? 'text-error' : 'text-base-content/60'}`}>{`${length} of 10 to 140 characters`}</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="new-topic" className="text-sm font-medium">Topic</label>
          <select id="new-topic" className="select select-sm" required value={topic} onChange={event => setTopic(event.target.value)}>
            <option value="" disabled>Choose</option>
            {(facets.data?.topics ?? []).map(t => <option key={t} value={t}>{words(t)}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="new-kind" className="text-sm font-medium">Answers are</label>
          <select id="new-kind" className="select select-sm" value={answerKind} onChange={event => setAnswerKind(event.target.value)}>
            {sport.roles.map(r => <option key={r.id} value={r.id}>{r.plural}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="new-difficulty" className="text-sm font-medium">Difficulty</label>
          <select id="new-difficulty" className="select select-sm" value={difficulty} onChange={event => setDifficulty(event.target.value)}>
            <option value="medium">medium</option>
            <option value="easy">easy</option>
            <option value="hard">hard</option>
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="new-notes" className="text-sm font-medium">Notes (optional, yours only)</label>
        <textarea id="new-notes" className="textarea textarea-sm w-full" rows={2} value={notes} onChange={event => setNotes(event.target.value)} />
      </div>
      {create.isError ? <div role="alert" className="alert alert-error text-sm">{create.error.message}</div> : null}
      <div>
        <button type="submit" className="btn btn-primary" disabled={!ready || create.isPending}>Write it and add answers</button>
      </div>
    </form>
  )
}
