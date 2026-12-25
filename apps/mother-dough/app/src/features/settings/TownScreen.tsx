import { useGoBack } from '@ld/app-kit/router'
import { FilterField } from '@ld/forms'
import { moveHim, TOWNS } from '@ld/mother-dough-core'
import { useState } from 'react'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { SETTINGS } from '@/lib/places'
import { game, useHim } from '@/lib/save/game'

/** A list to pick from. The phone is never asked where it is, and nothing can be typed in but what's on the list. */
export function TownScreen() {
  const { starter: { name, town } } = useHim()
  const goBack = useGoBack(SETTINGS)
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const found = TOWNS.filter(place => place.name.toLowerCase().includes(wanted))
  const count = found.length === 0 ? 'Not on the list. Somewhere near will do.' : `${found.length} found`

  function pick(id: string) {
    game.change(save => moveHim(save, id))
    goBack()
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title={`Where’s ${name}?`} onBack={goBack} />
      <ScreenBody className="gap-3">
        <p className="text-[1.0625rem] leading-snug">{wanted ? count : 'The whole family will see it, and that’s a lot of strangers. Pick somewhere big if you’d rather.'}</p>
        <ul className="flex flex-col gap-2">
          {found.map(place => (
            <li key={place.id}>
              <button type="button" aria-pressed={place.id === town} className={`flex min-h-13 w-full items-center rounded-2xl px-4 text-left text-lg font-extrabold ${place.id === town ? 'bg-jam text-white' : 'bg-base-100'}`} onClick={() => pick(place.id)}>{place.name}</button>
            </li>
          ))}
        </ul>
      </ScreenBody>
      <ScreenActions>
        <FilterField id="find-a-town" label="Look for a town" query={query} status={wanted ? count : undefined} onQueryChange={setQuery} onSubmit={() => found[0] && pick(found[0].id)} />
      </ScreenActions>
    </Screen>
  )
}
