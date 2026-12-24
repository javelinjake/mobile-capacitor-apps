import type { FormEvent } from 'react'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { NameField } from '@/components/NameField'
import { problemWords } from '@/lib/race/refusal'
import { useMeChange } from '@/lib/race/use-crews'

export function NameSheet({ open, name, onClose }: { open: boolean, name: string, onClose: () => void }) {
  return (
    <BottomSheet open={open} title="Change my name" onClose={onClose}>
      <NameForm name={name} onClose={onClose} />
    </BottomSheet>
  )
}

function NameForm({ name, onClose }: { name: string, onClose: () => void }) {
  const [draft, setDraft] = useState(name)
  const save = useMeChange()
  const next = draft.trim()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (next === name)
      onClose()
    else if (next && !save.isPending)
      save.mutate({ name: next }, { onSuccess: onClose })
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <NameField value={draft} onChange={setDraft} />
      {save.error ? <p role="alert" className="font-semibold">{problemWords(save.error)}</p> : null}
      <button type="submit" className="btn btn-primary btn-go" disabled={!next || save.isPending}>{save.isPending ? 'Saving' : 'Save'}</button>
    </form>
  )
}
