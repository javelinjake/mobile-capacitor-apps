import type { Change } from './queries'
import { useState } from 'react'
import { Kbd } from '@/components/Kbd'
import { useShortcut } from '@/hooks/useShortcut'

/** The question's wording: read, or edited in place. E starts editing, Enter saves, Escape leaves it as it was. */
export function PromptField({ prompt, change, busy, locked }: { prompt: string, change: (c: Change) => void, busy: boolean, locked: boolean }) {
  const [draft, setDraft] = useState<string | null>(null)
  useShortcut('e', () => setDraft(prompt), { enabled: !locked && draft === null })
  const length = draft?.replace(/\s+/g, ' ').trim().length ?? 0
  const valid = length >= 10 && length <= 140

  if (draft === null) {
    return (
      <div className="flex items-start gap-2">
        <h1 className="text-xl leading-snug font-bold">{prompt}</h1>
        {!locked
          ? (
              <button type="button" className="btn btn-ghost btn-xs mt-0.5 shrink-0" onClick={() => setDraft(prompt)}>
                Reword
                <Kbd>E</Kbd>
              </button>
            )
          : null}
      </div>
    )
  }
  const save = () => {
    if (!valid)
      return
    if (draft.trim() !== prompt)
      change({ method: 'PATCH', body: { prompt: draft }, done: 'Reworded' })
    setDraft(null)
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <label htmlFor="prompt" className="sr-only">The question</label>
      <textarea
        id="prompt"
        className="textarea w-full text-lg font-semibold"
        rows={2}
        autoFocus
        value={draft}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape')
            setDraft(null)
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            save()
          }
        }}
      />
      <div className="flex items-center gap-2 text-sm">
        <span className={valid ? 'text-base-content/60' : 'text-error'}>{`${length} of 10 to 140 characters`}</span>
        <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={() => setDraft(null)}>Cancel</button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={!valid || busy}>Save</button>
      </div>
    </form>
  )
}
