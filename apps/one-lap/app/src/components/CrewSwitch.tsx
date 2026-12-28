import type { Crew } from '@ld/one-lap-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { chooseCrew } from '@/lib/race/crew-choice'
import { peopleWords } from '@/lib/words'
import { TickIcon } from './icons'

/** For somebody in more than one group: whose table is this? Nothing for anybody else. */
export function CrewSwitch({ crews, chosen }: { crews: readonly Crew[], chosen: Crew | null }) {
  const [isOpen, setOpen] = useState(false)
  if (crews.length < 2)
    return null
  return (
    <>
      <button type="button" className="btn btn-words shrink-0" onClick={() => setOpen(true)}>Change group</button>
      <BottomSheet open={isOpen} title="Which group?" onClose={() => setOpen(false)}>
        <ul className="flex flex-col divide-y-2 divide-line">
          {crews.map(crew => (
            <li key={crew.id}>
              <button
                type="button"
                aria-pressed={crew.id === chosen?.id}
                className="flex min-h-15 w-full cursor-pointer items-center gap-3 py-2 text-left"
                onClick={() => {
                  chooseCrew(crew.id)
                  setOpen(false)
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-bold">{crew.name}</span>
                  <span className="block">{peopleWords(crew.members.length)}</span>
                </span>
                {crew.id === chosen?.id ? <TickIcon className="size-7 text-you" /> : null}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </>
  )
}
