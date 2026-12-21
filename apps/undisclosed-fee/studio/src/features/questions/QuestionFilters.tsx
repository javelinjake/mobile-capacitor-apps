import type { ListFilter } from './queries'
import { useEffect, useRef, useState } from 'react'
import { Kbd } from '@/components/Kbd'
import { useShortcut } from '@/hooks/useShortcut'
import { words } from '@/lib/format'
import { useFacets } from './queries'

/** The queues most often wanted, as one click. */
const PRESETS: Array<{ label: string, filter: ListFilter }> = [
  { label: 'Waiting for you', filter: { status: 'flagged', decided: 'no' } },
  { label: 'Approved', filter: { status: 'approved' } },
  { label: 'Rejected', filter: { status: 'rejected' } },
  { label: 'Written by hand', filter: { template: 'manual' } },
  { label: 'Everything', filter: {} },
]

const STATUSES = ['flagged', 'draft', 'approved', 'scheduled', 'used', 'rejected', 'retired']

function Select({ label, value, options, onChange }: { label: string, value: string | undefined, options: Array<{ value: string, label: string }>, onChange: (value: string | undefined) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-base-content/60">{label}</span>
      <select className="select select-sm w-full" value={value ?? ''} onChange={event => onChange(event.target.value || undefined)}>
        <option value="">Any</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

function same(a: ListFilter, b: ListFilter) {
  const keys: Array<keyof ListFilter> = ['status', 'topic', 'difficulty', 'kind', 'template', 'flag', 'search', 'decided']
  return keys.every(k => (a[k] ?? '') === (b[k] ?? ''))
}

export function QuestionFilters({ value, onChange }: { value: ListFilter, onChange: (filter: ListFilter) => void }) {
  const facets = useFacets()
  const [text, setText] = useState(value.search ?? '')
  const searchRef = useRef<HTMLInputElement>(null)
  useShortcut('/', () => searchRef.current?.focus())

  // Typing filters once the person pauses; the box follows the address when it changes elsewhere.
  const [shown, setShown] = useState(value.search)
  if (shown !== value.search) {
    setShown(value.search)
    setText(value.search ?? '')
  }
  useEffect(() => {
    if ((value.search ?? '') === text.trim())
      return
    const timer = window.setTimeout(() => onChange({ ...value, search: text.trim() || undefined, offset: undefined }), 250)
    return () => window.clearTimeout(timer)
  }, [text, value, onChange])

  const set = (patch: ListFilter) => onChange({ ...value, ...patch, offset: undefined })
  const f = facets.data
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map(p => (
          <button key={p.label} type="button" className={`btn btn-xs ${same(value, p.filter) ? 'btn-primary' : 'btn-ghost border-base-300'}`} onClick={() => onChange(p.filter)}>
            {p.label}
          </button>
        ))}
      </div>
      <label className="input input-sm w-full">
        <span className="sr-only">Search the wording</span>
        <input ref={searchRef} type="search" placeholder="Search the wording" value={text} onChange={event => setText(event.target.value)} onKeyDown={event => event.key === 'Escape' && event.currentTarget.blur()} />
        <Kbd>/</Kbd>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Select label="Status" value={value.status} options={STATUSES.map(s => ({ value: s, label: s }))} onChange={status => set({ status })} />
        <Select label="Decided" value={value.decided} options={[{ value: 'no', label: 'Not yet' }, { value: 'yes', label: 'By a person' }]} onChange={decided => set({ decided })} />
        <Select label="Topic" value={value.topic} options={(f?.topics ?? []).map(t => ({ value: t, label: words(t) }))} onChange={topic => set({ topic })} />
        <Select label="Difficulty" value={value.difficulty} options={[{ value: 'easy', label: 'easy' }, { value: 'medium', label: 'medium' }, { value: 'hard', label: 'hard' }]} onChange={difficulty => set({ difficulty })} />
        <Select label="Answers are" value={value.kind} options={(f?.answerKinds ?? []).map(k => ({ value: k, label: k }))} onChange={kind => set({ kind })} />
        <Select label="Flag" value={value.flag} options={(f?.flags ?? []).map(x => ({ value: x.flag, label: `${words(x.flag)} (${x.count})` }))} onChange={flag => set({ flag })} />
        <div className="col-span-2">
          <Select label="Kind of question" value={value.template} options={(f?.templates ?? []).map(t => ({ value: t.id, label: `${t.label} (${t.count})` }))} onChange={template => set({ template })} />
        </div>
      </div>
    </div>
  )
}
