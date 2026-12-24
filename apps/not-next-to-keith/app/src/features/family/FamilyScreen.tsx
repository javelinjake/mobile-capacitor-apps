import type { Person } from '@ld/not-next-to-keith-core'
import { PEOPLE } from '@ld/not-next-to-keith-core'
import { useNavigate } from 'react-router'
import { FacePicture } from '@/components/faces/Face'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { familyPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'
import { PersonCard } from './PersonCard'
import { Portrait } from './Portrait'

/** The family album: who has been met, and what is going on between them. */
export function FamilyScreen({ chosen }: { chosen?: Person }) {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const hasMet = (person: Person) => save.met.includes(person)
  const shown = chosen && hasMet(chosen) ? chosen : PEOPLE.find(({ id }) => hasMet(id))?.id

  return (
    <Screen onBack={goBack}>
      <TitleBar title="The family" subtitle={`${save.met.length} of ${PEOPLE.length} met`} onBack={goBack} />
      <ScreenBody className="gap-3.5">
        <ul className="grid shrink-0 grid-cols-5 gap-x-2 gap-y-2.5">
          {PEOPLE.map(relative => (
            <li key={relative.id}>
              <Portrait
                relative={relative}
                hasMet={hasMet(relative.id)}
                isChosen={relative.id === shown}
                onChoose={() => void navigate(familyPlace(relative.id), { replace: true })}
              />
            </li>
          ))}
        </ul>
        <section className="shrink-0 rounded-box bg-base-100 p-4 text-base-content" aria-live="polite">
          {shown ? <PersonCard person={shown} save={save} /> : <NobodyYet />}
        </section>
      </ScreenBody>
    </Screen>
  )
}

function NobodyYet() {
  return (
    <div className="flex items-center gap-3.5">
      <FacePicture person="nan" size={68} />
      <p className="text-lg leading-snug">“Finish a wedding, love, and I’ll introduce you.”</p>
    </div>
  )
}
