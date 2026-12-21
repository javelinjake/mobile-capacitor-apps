import type { ServedQuestion } from '@ld/undisclosed-fee-core'
import { Combobox } from '@ld/forms'
import { StepPips, TimerBar } from '@ld/ui'
import { useMemo, useState } from 'react'
import { edition, gameConfig } from '../../../config/client'
import { usePeople } from '../../../hooks/use-game'
import { peopleSuggester } from '../lib/suggester'

/** The clock turns red, and the phone starts to buzz, for the last ten seconds. */
export const WARNING_MS = 10_000

/**
 * "Skip": for a player who does not know and does not want to guess. The intern signs nobody for the same £50m as a
 * miss. One tap skips: a confirm step turned the button red, and red here means a mistake, so it read as one.
 */
function SkipButton({ disabled, onSkip }: { disabled: boolean, onSkip: () => void }) {
  return (
    <button type="button" className="btn btn-outline ld-label min-h-11 shrink-0 px-3 text-sm" disabled={disabled} aria-label="Skip this question" onClick={onSkip}>
      Skip
    </button>
  )
}

/**
 * One question: the prompt and the 30-second clock at the top, the answer box at the bottom of the screen, just
 * above the phone's keyboard, with suggestions opening upwards over the gap so the keyboard never hides them. A pick
 * submits at once.
 */
export function QuestionView({ question, total, remainingMs, disabled, onPick, onSkip }: { question: ServedQuestion, total: number, remainingMs: number, disabled: boolean, onPick: (personId: string) => void, onSkip: () => void }) {
  const { data } = usePeople()
  const [query, setQuery] = useState('')
  const suggest = useMemo(() => (data ? peopleSuggester(data.people) : null), [data])
  // With more than two kinds of answer (a driver, a team, a circuit), each suggestion says which it is: Bruce McLaren
  // and McLaren are different answers.
  const options = useMemo(() => {
    if (!suggest)
      return []
    const { roles } = edition()
    const kindOf = roles.length > 2 ? new Map(roles.map(role => [role.id, role.label])) : null
    return suggest(query).map(person => ({ id: person.id, label: person.name, hint: kindOf?.get(person.kind) }))
  }, [suggest, query])

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-3">
      {/* At the top, not by the answer box: the bottom of the screen is the keyboard's. */}
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="ld-label whitespace-nowrap text-base text-base-content/70">
            {`Question ${question.index + 1} of ${total}`}
          </p>
          <StepPips label={`Question ${question.index + 1} of ${total}`} states={Array.from({ length: total }, (_, i) => (i < question.index ? 'done' : i === question.index ? 'current' : 'todo'))} />
        </div>
        <SkipButton disabled={disabled} onSkip={onSkip} />
      </div>
      <TimerBar totalMs={gameConfig().answerSeconds * 1000} remainingMs={remainingMs} warningMs={WARNING_MS} />
      <h1 className="text-3xl font-semibold leading-tight">{question.prompt}</h1>
      <Combobox
        id="answer"
        label="Your answer: any name on file"
        query={query}
        onQueryChange={setQuery}
        options={options}
        onSelect={option => onPick(option.id)}
        minChars={gameConfig().minChars}
        placeholder="Type three letters"
        emptyText={data ? 'Nobody on file by that name. Keep typing, or report it after.' : 'Loading names…'}
        disabled={disabled}
        autoFocus
        placement="above"
        className="mt-auto pb-3"
        inputClassName="ld-display h-16 bg-neutral text-3xl text-neutral-content uppercase"
      />
    </div>
  )
}
