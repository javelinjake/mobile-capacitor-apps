import type { FormEvent } from 'react'
import { LONGEST_NAME, tidyName } from '@ld/high-tide-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'

/** Asks for a first name, once, before the first result is sent. Nothing else in the game wants one. */
export function NameSheet({ isOpen, onClose, onName }: { isOpen: boolean, onClose: () => void, onName: (name: string) => void }) {
  const [text, setText] = useState('')
  const name = tidyName(text)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name)
      onName(name)
  }

  return (
    <BottomSheet open={isOpen} title="What do they call you?" onClose={onClose}>
      <form className="flex flex-col gap-3 text-ink" onSubmit={submit}>
        <label className="flex flex-col gap-1.5 text-lg font-bold">
          First name
          <input type="text" autoComplete="given-name" autoCapitalize="words" enterKeyHint="send" maxLength={LONGEST_NAME} className="input h-14 w-full text-lg" value={text} onChange={event => setText(event.target.value)} />
        </label>
        <p className="text-base font-semibold">It’s only for the daily table, and only goes to whoever you send your go to.</p>
        <button type="submit" className="btn btn-secondary w-full" disabled={!name}>Send my go</button>
      </form>
    </BottomSheet>
  )
}

/** Takes a result that came as a message instead of a link. */
export function PasteSheet({ isOpen, onClose, onText, onPaste }: { isOpen: boolean, onClose: () => void, onText: (text: string) => void, onPaste: () => Promise<string | null> }) {
  const [text, setText] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    onText(text)
    setText('')
  }

  return (
    <BottomSheet open={isOpen} title="Add a mate’s go" onClose={onClose}>
      <form className="flex flex-col gap-3 text-ink" onSubmit={submit}>
        <label className="flex flex-col gap-1.5 text-lg font-bold">
          Paste the message they sent
          <textarea rows={3} autoComplete="off" autoCapitalize="off" spellCheck={false} className="textarea w-full text-base" value={text} onChange={event => setText(event.target.value)} />
        </label>
        <div className="flex gap-3">
          <button type="button" className="btn btn-neutral flex-1" onClick={() => void onPaste().then(copied => setText(copied ?? ''))}>Paste</button>
          <button type="submit" className="btn btn-secondary flex-1" disabled={text.trim() === ''}>Add it</button>
        </div>
      </form>
    </BottomSheet>
  )
}
