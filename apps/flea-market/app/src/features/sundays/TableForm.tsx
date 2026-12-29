import type { FairGo } from '@ld/flea-market-core'
import type { SubmitEvent } from 'react'
import { TABLE } from '@ld/flea-market-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useId, useState } from 'react'
import { game, useSave } from '@/lib/save/game'
import { sayRefusal } from '@/lib/tables/refusals'
import { useTableMove } from '@/lib/tables/use-tables'

const LONGEST_CODE = 16

interface TableFormProps {
  /** Null while it is shut. */
  kind: 'start' | 'join' | null
  date: string
  go: FairGo | null
  /** The code of a table they have been sent a link to. */
  invited: string | null
  onClose: () => void
  /** With the table that is new. */
  onDone: (id: string) => void
}

/** Starting a table, or joining one with the code somebody sent. */
export function TableForm({ kind, date, go, invited, onClose, onDone }: TableFormProps) {
  return (
    <BottomSheet open={kind !== null} title={kind === 'join' ? 'Join a table' : 'Start a table'} onClose={onClose}>
      {kind ? <Fields key={kind} kind={kind} date={date} go={go} invited={invited} onDone={onDone} /> : null}
    </BottomSheet>
  )
}

function Fields({ kind, date, go, invited, onDone }: { kind: 'start' | 'join', date: string, go: FairGo | null, invited: string | null, onDone: (id: string) => void }) {
  const save = useSave()
  const [name, setName] = useState(save.name)
  const isJoining = kind === 'join'
  const [other, setOther] = useState(isJoining && invited ? invited.slice(0, LONGEST_CODE) : '')
  const move = useTableMove(date, go)
  const isReady = name.trim() !== '' && other.trim() !== '' && !move.isPending

  function send(event: SubmitEvent) {
    event.preventDefault()
    if (!isReady)
      return
    const words = { name: name.trim(), other: other.trim() }
    game.change(save => save.name === words.name ? save : { ...save, name: words.name })
    move.mutate(isJoining ? { kind, name: words.name, code: words.other } : { kind, name: words.name, table: words.other }, {
      onSuccess: ({ tables }) => {
        const newest = isJoining ? tables.find(({ code }) => code === words.other.toUpperCase()) ?? tables.at(-1) : tables.at(-1)
        onDone(newest?.id ?? '')
      },
    })
  }

  return (
    <form className="mx-auto flex max-w-md flex-col gap-4 pb-1" onSubmit={send}>
      <Field label={isJoining ? 'The table’s code' : 'What’s the table called?'} hint={isJoining ? undefined : 'Harbour Lane, the allotment, Mum’s side'} value={other} longest={isJoining ? LONGEST_CODE : TABLE.longestTableName} isCode={isJoining} onChange={setOther} />
      <Field label="Your first name" value={name} longest={TABLE.longestName} onChange={setName} />
      {move.isError ? <p role="alert" className="font-semibold text-error">{sayRefusal(move.error)}</p> : null}
      <button type="submit" className="btn btn-primary btn-main w-full" aria-disabled={!isReady || undefined}>{isJoining ? 'Join' : 'Start it'}</button>
    </form>
  )
}

interface FieldProps { label: string, hint?: string, value: string, longest: number, isCode?: boolean, onChange: (value: string) => void }

function Field({ label, hint, value, longest, isCode = false, onChange }: FieldProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-lg font-bold">{label}</label>
      <input
        id={id}
        type="text"
        className={`input min-h-[3.25rem] w-full border-2 border-take bg-white text-lg ${isCode ? 'uppercase tracking-widest' : ''}`}
        value={value}
        maxLength={longest}
        autoComplete={isCode ? 'off' : 'given-name'}
        autoCapitalize={isCode ? 'characters' : 'words'}
        autoCorrect="off"
        spellCheck={false}
        placeholder={hint}
        onChange={event => onChange(event.target.value)}
      />
    </div>
  )
}
