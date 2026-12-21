import type { AnswerListEntry } from '@ld/undisclosed-fee-core'
import { BottomSheet } from '@ld/mobile-ui'
import { ErrorState } from '@ld/ui'
import { bandLabel } from '@ld/undisclosed-fee-core'
import { useState } from 'react'
import { gameConfig } from '../../config/client'
import { useAnswers } from '../../hooks/use-game'
import { SHORT, shortList } from '../../lib/game/short-list'
import { formatError } from '../../utils/format-error'
import { Fee } from './Fee'

function AnswerList({ all, mates, note }: { all: AnswerListEntry[], mates?: Map<string, string[]>, note?: string }) {
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const folded = query.trim().toLowerCase()
  const long = all.length > SHORT
  const shown = folded ? all.filter(answer => answer.name.toLowerCase().includes(folded)) : showAll ? all : shortList(all, mates)
  const count = `${all.length} valid ${all.length === 1 ? 'answer' : 'answers'}`
  return (
    <div className="flex flex-col gap-2">
      {note ? <p className="text-lg font-semibold leading-tight text-error">{note}</p> : null}
      <p className="ld-label text-sm text-base-content/70">{long && !showAll && !folded ? `${count}. The ${shown.length} to know, cheapest first` : `${count}, cheapest first`}</p>
      {long
        ? <input type="search" aria-label="Find an answer" placeholder={`Search all ${all.length}`} className="input w-full" value={query} onChange={event => setQuery(event.target.value)} />
        : null}
      <ul className="flex flex-col gap-1">
        {shown.map((answer) => {
          const picked = mates?.get(answer.personId)
          return (
            <li key={answer.personId} className={`flex items-center justify-between gap-3 px-3 py-2 ${answer.mine ? 'bg-base-300 shadow-[inset_4px_0_0_var(--color-primary)]' : 'bg-base-200'}`}>
              <span className="flex min-w-0 flex-col">
                <span className="ld-display truncate text-xl">
                  {answer.name}
                  {answer.mine ? <span className="ld-label pl-2 text-sm text-primary">Yours</span> : null}
                </span>
                <span className="ld-label truncate text-xs text-base-content/70">
                  {[bandLabel(answer.band, gameConfig()), picked?.length ? picked.join(', ') : answer.pickedToday ? `${answer.pickedToday} signed today` : 'Nobody today'].join(' · ')}
                </span>
              </span>
              <Fee fee={answer.fee} band={answer.band} className="shrink-0 text-2xl" />
            </li>
          )
        })}
        {shown.length === 0 ? <li className="px-3 py-2 text-base-content/70">No answer by that name.</li> : null}
      </ul>
      {long && !showAll && !folded
        ? <button type="button" className="btn btn-outline ld-display min-h-12 text-xl" onClick={() => setShowAll(true)}>{`Show all ${all.length} answers`}</button>
        : null}
    </div>
  )
}

/**
 * The valid answers to one of the day's questions, cheapest first: what each would have cost, which one you signed
 * and how many signed it today. A long list opens on the few that matter, with a search over all of them and "Show
 * all". `mates` adds who in a league picked it, by person id. `note` is a line above the list, such as the joke for
 * the player's own miss.
 */
export function AnswersSheet({ day, index, mates, note, onClose }: { day: string, index: number | null, mates?: Map<string, string[]>, note?: string, onClose: () => void }) {
  const answers = useAnswers(day, index)
  return (
    <BottomSheet open={index !== null} title={answers.data?.prompt ?? `Question ${(index ?? 0) + 1}`} onClose={onClose}>
      {answers.isPending ? <p>Looking…</p> : null}
      {answers.error ? <ErrorState title="Could not load the answers" body={formatError(answers.error)} /> : null}
      {/* Keyed by question: the search and "Show all" start again for each one opened. */}
      {answers.data && index !== null ? <AnswerList key={`${day}:${index}`} all={answers.data.answers} mates={mates} note={note} /> : null}
    </BottomSheet>
  )
}
