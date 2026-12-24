import type { FormEvent } from 'react'
import { BottomSheet, SegmentedControl } from '@ld/mobile-ui'
import { LONGEST_NAME, tidyName } from '@ld/thatll-do-core'
import { useState } from 'react'
import { problemWords, useJoinTable, useStartTable } from '@/lib/trial/table'

type Way = 'start' | 'join'

/** A first name, and either a new table or somebody else's. */
function MatesForm({ onStarted, onJoined }: { onStarted: () => void, onJoined: () => void }) {
  const [way, setWay] = useState<Way>('start')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState('')
  const start = useStartTable()
  const join = useJoinTable()
  const isBusy = start.isPending || join.isPending

  async function send(tidy: string) {
    try {
      if (way === 'start')
        await start.mutateAsync({ name: tidy })
      else
        await join.mutateAsync({ name: tidy, code: code.trim() })
    }
    catch (error) {
      setProblem(problemWords(error))
      return
    }
    if (way === 'start')
      onStarted()
    else
      onJoined()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const tidy = tidyName(name)
    if (!tidy) {
      setProblem('Put a first name in, just letters.')
    }
    else if (way === 'join' && code.trim() === '') {
      setProblem('Put the code in. Whoever started the table has it.')
    }
    else {
      setProblem('')
      void send(tidy)
    }
  }

  return (
    <form className="mx-auto flex max-w-[34rem] flex-col gap-4 pb-1" onSubmit={submit} noValidate>
      <SegmentedControl
        label="Start a table or join one"
        options={[{ value: 'start', label: 'Start a table' }, { value: 'join', label: 'Join one' }]}
        value={way}
        onChange={(next) => {
          setWay(next === 'join' ? 'join' : 'start')
          setProblem('')
        }}
      />
      <label className="flex flex-col gap-1.5 text-lg font-semibold">
        Your first name
        <input className="input w-full font-medium" value={name} maxLength={LONGEST_NAME} autoComplete="given-name" autoCapitalize="words" enterKeyHint={way === 'start' ? 'done' : 'next'} onChange={event => setName(event.target.value)} />
      </label>
      {way === 'join'
        ? (
            <label className="flex flex-col gap-1.5 text-lg font-semibold">
              The table’s code
              <input className="input w-full font-medium uppercase" value={code} maxLength={12} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="done" onChange={event => setCode(event.target.value)} />
            </label>
          )
        : null}
      <p className="text-[1.0625rem] font-medium leading-snug">Everybody on the table sees your name and your times. That’s all we’re sent, and there’s no account.</p>
      <p role="alert" className="min-h-6 text-[1.0625rem] font-semibold leading-snug text-error empty:min-h-0">{problem}</p>
      <button type="submit" className="btn btn-primary btn-main w-full" disabled={isBusy}>{way === 'start' ? 'Start a table' : 'Join the table'}</button>
    </form>
  )
}

/** `onStarted`: they have a table of their own, and nobody else on it yet. */
export function MatesSheet({ open, onStarted, onClose }: { open: boolean, onStarted: () => void, onClose: () => void }) {
  return (
    <BottomSheet open={open} title="Play against mates" onClose={onClose}>
      <MatesForm onStarted={onStarted} onJoined={onClose} />
    </BottomSheet>
  )
}
