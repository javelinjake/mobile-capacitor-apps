import type { Bake, BakeId } from '@ld/mother-dough-core'
import { useGoBack } from '@ld/app-kit/router'
import { bakeById, BAKES, bakesMade, bakeWithHim, canBake, describe, stateNow } from '@ld/mother-dough-core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BakePicture } from '@/components/art/things'
import { GoIcon } from '@/components/icons'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { timeNow, useTime } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { HOME } from '@/lib/places'
import { game, useHim } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'

const sayHowHeIs = ({ title, detail }: { title: string, detail: string }) => `${title}. ${detail}.`

/** What can be made with half of him, and everything that has been. */
export function BakeScreen() {
  const { starter, bakes } = useHim()
  const now = useTime()
  const goBack = useGoBack()
  const [made, setMade] = useState<BakeId | null>(null)
  const isDoubled = stateNow(starter, now).mood === 'doubled'

  function bake(id: BakeId) {
    game.change(save => bakeWithHim(save, id, timeNow()))
    playSound('ding')
    haptics.buzz('success')
    setMade(id)
  }

  if (made)
    return <OutOfTheOven id={made} number={bakes[made]} />

  return (
    <Screen onBack={goBack}>
      <TitleBar title={isDoubled ? 'What’ll it be?' : 'Baked so far'} onBack={goBack} />
      <ScreenBody isOnlyWords={!isDoubled} className="gap-3">
        <p className="mb-1 text-[1.0625rem] leading-snug">
          {isDoubled ? 'It takes half of him. The other half stays in the jar.' : `He has to double first. ${sayHowHeIs(describe(starter, now))}`}
        </p>
        <ul className="flex flex-col gap-2.5">
          {BAKES.map(bakeable => (
            <li key={bakeable.id}>
              {canBake(bakeable.id, starter, now)
                ? <button type="button" className="flex w-full rounded-[1.25rem] bg-base-100 text-left" onClick={() => bake(bakeable.id)}><Row bake={bakeable} times={bakes[bakeable.id]} under={bakeable.needs} canMake /></button>
                : <div className="rounded-[1.25rem] bg-white/60"><Row bake={bakeable} times={bakes[bakeable.id]} under={isDoubled ? bakeable.problem(starter, now)! : bakeable.needs} /></div>}
            </li>
          ))}
        </ul>
        {bakesMade(bakes) === 0 ? null : <p className="mt-1 text-center text-base font-bold">{bakesMade(bakes) === 1 ? 'One bake so far' : `${bakesMade(bakes)} bakes so far`}</p>}
      </ScreenBody>
    </Screen>
  )
}

function Row({ bake, times, under, canMake = false }: { bake: Bake, times: number, under: string, canMake?: boolean }) {
  return (
    <span className="flex min-h-[5.25rem] w-full items-center gap-3 px-3.5 py-2.5">
      <BakePicture id={bake.id} className="h-13 w-18 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="big-words text-[1.375rem]">{bake.name}</span>
        <span className="text-base leading-snug">{under}</span>
      </span>
      {times > 0 ? <span className="shrink-0 text-base font-extrabold" aria-label={times === 1 ? 'made once' : `made ${times} times`}>{`×${times}`}</span> : null}
      {canMake ? <GoIcon /> : null}
    </span>
  )
}

/** The moment. Then he goes back to being half a jar. */
function OutOfTheOven({ id, number }: { id: BakeId, number: number }) {
  const navigate = useNavigate()
  const { name, joke } = bakeById(id)
  const goHome = () => void navigate(HOME, { replace: true })
  return (
    <Screen onBack={goHome}>
      <ScreenBody isOnlyWords className="items-center justify-center text-center">
        <div className="popping-in rounded-[2rem] bg-base-100 px-8 py-6"><BakePicture id={id} className="h-44 w-60" /></div>
        <h1 className="mt-8 text-4xl">{number === 1 ? `Your first ${name.toLowerCase()}` : `${name} number ${number}`}</h1>
        <p className="mt-2.5 text-xl font-bold">{`${joke}.`}</p>
      </ScreenBody>
      <ScreenActions><button type="button" className="btn btn-primary btn-main" onClick={goHome}>Lovely</button></ScreenActions>
    </Screen>
  )
}
