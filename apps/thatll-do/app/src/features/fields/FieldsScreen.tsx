import type { FieldGroup, Save } from '@ld/thatll-do-core'
import { FIELDS as ALL_FIELDS, findField, flockBy, GROUPS, isGroupOpen, isOpen, nextField, starsOf } from '@ld/thatll-do-core'
import { useNavigate } from 'react-router'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { Stars } from '@/components/Stars'
import { fieldPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'

const fieldsIn = ({ from, to }: FieldGroup) => ALL_FIELDS.filter(({ id }) => id >= from && id <= to)

function FieldTile({ id, name, save, isNext, onPlay }: { id: number, name: string, save: Save, isNext: boolean, onPlay: () => void }) {
  const stars = starsOf(save, id)
  const isHere = isOpen(save, id)
  const look = isNext ? 'bg-star' : isHere ? 'bg-base-100' : 'bg-locked'
  const label = `Field ${id}, ${name}. ${stars > 0 ? `${stars} of 3 stars` : isNext ? 'You’re up to this one' : 'Not open yet'}`
  return (
    <li>
      <button type="button" aria-label={label} disabled={!isHere} className={`flex h-[4.125rem] w-full flex-col items-center justify-center rounded-[1.375rem] pt-1 text-[1.4375rem] font-bold leading-none ${look}`} onClick={onPlay}>
        {id}
        {stars > 0 ? <span className="mt-1" aria-hidden="true"><Stars count={stars} size={15} /></span> : null}
      </button>
    </li>
  )
}

/** What a group says at its right: its stars, or what it wants before it opens. */
function groupWords(save: Save, group: FieldGroup): string {
  const isStarted = save.fields[group.from] !== undefined || (nextField(save)?.id === group.from && isGroupOpen(save, group.from))
  if (isStarted)
    return `${fieldsIn(group).reduce((sum, { id }) => sum + starsOf(save, id), 0)} of ${(group.to - group.from + 1) * 3} stars`
  if (group.needs > 0 && !save.fellOpen)
    return `Bring ${group.needs} sheep`
  return `After field ${group.from - 1}`
}

function Group({ group, save, onPlay }: { group: FieldGroup, save: Save, onPlay: (id: number) => void }) {
  const next = nextField(save)
  const isHidden = group.needs > 0 && !isGroupOpen(save, group.from)
  return (
    <section aria-labelledby={`group-${group.id}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`group-${group.id}`} className="text-2xl font-extrabold">{group.name}</h2>
        <p className="text-lg font-semibold">{groupWords(save, group)}</p>
      </div>
      {isHidden || save.fields[group.from] === undefined ? <p className="text-lg font-medium leading-snug">{group.about}</p> : null}
      {isHidden
        ? null
        : (
            <ul className="mt-2.5 grid grid-cols-5 gap-2.5">
              {fieldsIn(group).map(({ id, name }) => <FieldTile key={id} id={id} name={name} save={save} isNext={next?.id === id && isOpen(save, id)} onPlay={() => onPlay(id)} />)}
            </ul>
          )}
    </section>
  )
}

/** A flock that has lost a lot can get some back. Said only to somebody who needs it. */
function CatchUp({ save }: { save: Save }) {
  const next = nextField(save)
  const isShort = next && next.id > 1 && save.flock < flockBy(next.id - 1)
  if (!isShort || save.flock < 40)
    return null
  return <p className="rounded-[1.375rem] bg-quiet px-4 py-3 text-lg font-medium leading-snug">Want some back? Three stars at any old field bring lambs, one for every 40 sheep.</p>
}

/** Hills, for the page behind the fields. */
function Hills() {
  return (
    <svg viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <path d="M-10 340Q100 294 200 332T400 318V900H-10Z" className="fill-meadow-light" />
      <path d="M-10 590Q100 544 200 582T400 568V900H-10Z" className="fill-meadow-deep" />
      <path d="M-10 700Q100 654 200 692T400 678V900H-10Z" className="fill-grass" />
    </svg>
  )
}

export function FieldsScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const last = findField(ALL_FIELDS.length)!
  const isAtTheEnd = save.fields[last.id - 1] !== undefined

  return (
    <Screen onBack={goBack} behind={<Hills />}>
      <TitleBar title="Fields" onBack={goBack} />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <ScreenBody className="gap-6 pt-2">
          <CatchUp save={save} />
          {GROUPS.map(group => <Group key={group.id} group={group} save={save} onPlay={id => void navigate(fieldPlace(id))} />)}
          {isAtTheEnd
            ? null
            : (
                <section className="rounded-[1.5rem] bg-base-100 px-[1.125rem] py-4">
                  <h2 className="text-2xl font-extrabold leading-tight">{last.name}</h2>
                  <p className="mt-0.5 text-lg font-medium leading-snug">Field 30. Three hundred sheep, one gate. You’ll need all of them.</p>
                </section>
              )}
        </ScreenBody>
      </div>
    </Screen>
  )
}
