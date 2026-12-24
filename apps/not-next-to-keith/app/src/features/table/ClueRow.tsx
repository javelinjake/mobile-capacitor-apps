import type { ClueState, SpokenClue } from '@ld/not-next-to-keith-core'
import { plainMeaning } from '@ld/not-next-to-keith-core'
import { useState } from 'react'
import { CrossIcon, DotIcon, TickIcon } from '@/components/icons'
import { useSettings } from '@/lib/save/game'

const LOOKS: Record<ClueState, { row: string, said: string }> = {
  'yes': { row: 'bg-success text-success-content', said: 'Met' },
  'no': { row: 'bg-error text-error-content', said: 'Broken' },
  'not yet': { row: 'bg-base-200 text-ink', said: 'Not known yet' },
}

function StateIcon({ state }: { state: ClueState }) {
  if (state === 'yes')
    return <TickIcon />
  return state === 'no' ? <CrossIcon /> : <DotIcon />
}

/** One clue, as the family says it. Tapping it says it plainly. */
export function ClueRow({ clue, state, outlined }: { clue: SpokenClue, state: ClueState, outlined: boolean }) {
  const settings = useSettings()
  const [isPlain, setPlain] = useState(false)
  const { row, said } = LOOKS[state]
  const stripes = settings.patterns && state === 'no' ? 'keith-stripes' : ''
  const outline = outlined ? 'outline-3 -outline-offset-1 outline-candle' : ''

  return (
    <li>
      <button
        type="button"
        data-state={state}
        data-outlined={outlined}
        aria-expanded={isPlain}
        className={`flex min-h-[2.5625rem] w-full items-center gap-2.5 rounded-[0.6875rem] px-3 py-1 text-left font-medium ${settings.largerClues ? 'text-xl leading-snug' : 'text-base leading-tight'} ${row} ${stripes} ${outline}`}
        onClick={() => setPlain(!isPlain)}
      >
        {settings.patterns ? <StateIcon state={state} /> : null}
        <span className="min-w-0 flex-1 py-0.5">
          {clue.words}
          <span className="sr-only">
            {`. ${said}.`}
          </span>
          {isPlain ? <span className="block text-[0.9375rem] font-normal leading-snug">{plainMeaning(clue)}</span> : null}
        </span>
      </button>
    </li>
  )
}
