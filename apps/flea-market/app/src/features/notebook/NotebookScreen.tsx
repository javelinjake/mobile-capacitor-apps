import type { PersonFacts } from '@ld/flea-market-core'
import { PEOPLE } from '@ld/flea-market-core'
import { PersonPicture } from '@/components/art/PersonPicture'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { useSave } from '@/lib/save/game'

/** What you have learned about everybody you have sold to. It never says a number. */
export function NotebookScreen({ onBack }: { onBack: () => void }) {
  const { soldTo, unlocked } = useSave()
  const met = PEOPLE.filter(({ id }) => (soldTo[id] ?? 0) > 0)
  const isAnyoneShut = !unlocked && PEOPLE.some(({ isFree }) => !isFree)

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Notebook" onBack={onBack} />
      <ScreenBody isOnlyWords className="gap-2.5">
        <p className="px-1 pb-1 text-[1.125rem] font-semibold leading-snug">{met.length === 0 ? 'Sell somebody something, and what you’ve learned about them goes in here.' : 'What you’ve learned from selling to them.'}</p>
        <ul className="flex flex-col gap-2">
          {PEOPLE.map(person => <Entry key={person.id} person={person} isMet={met.includes(person)} />)}
        </ul>
        {isAnyoneShut ? <p className="px-1 pt-1 text-[1.0625rem] leading-snug">Four of them only come once you’ve got the whole hall to mend.</p> : null}
      </ScreenBody>
    </Screen>
  )
}

function Entry({ person: { id, name, learned }, isMet }: { person: PersonFacts, isMet: boolean }) {
  return (
    <li className={`flex min-h-[4.75rem] items-center gap-3 rounded-2xl px-3 py-1.5 ${isMet ? 'bg-base-100' : 'bg-base-100/60'}`}>
      <PersonPicture who={id} isUnmet={!isMet} className="h-16 w-16 shrink-0 object-contain" />
      <div className="min-w-0 flex-1">
        <h2 className="text-[1.1875rem] font-bold leading-tight">{isMet ? name : 'Not met yet'}</h2>
        {isMet ? <p className="mt-0.5 text-[1.0625rem] leading-tight text-quiet">{learned}</p> : null}
      </div>
    </li>
  )
}
