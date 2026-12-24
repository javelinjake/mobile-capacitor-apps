import type { Ending } from '@ld/any-other-business-core'
import { ENDINGS } from '@ld/any-other-business-core'
import { useGoBack } from '@ld/app-kit/router'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { useSave } from '@/lib/save/game'

/** Put down in a hurry, so no two lie quite straight. */
const TILTS = ['-rotate-[0.8deg]', 'rotate-[0.7deg]', 'rotate-[0.5deg]', '-rotate-[0.6deg]']

function Found({ ending, index }: { ending: Ending, index: number }) {
  return (
    <li className={`flex min-h-[5.75rem] flex-col justify-between gap-1.5 rounded-md bg-paper px-3 py-2.5 text-ink ${TILTS[index % TILTS.length]}`}>
      <span className="font-display text-base leading-tight">{ending.title}</span>
      <span className="text-sm font-semibold leading-tight text-stamp">{ending.cause}</span>
    </li>
  )
}

function Hint({ ending }: { ending: Ending }) {
  return (
    <li className="flex min-h-[4rem] flex-col justify-center rounded-md border-[3px] border-dashed border-tick px-3 py-2">
      <span className="text-sm leading-tight">Hint</span>
      <span className="text-base font-bold leading-tight">{ending.hint}</span>
    </li>
  )
}

function scoreInWords(found: number, left: number): string {
  if (left === 0)
    return `All ${found} found. You can’t be dismissed any more ways.`
  return `${found} of ${found + left} found. ${found === 0 ? 'They’re all your fault, in advance.' : `The other ${left} ${left === 1 ? 'is' : 'are'} worse.`}`
}

/** Every way it can go wrong. The ones that already have come first, the latest at the top. */
export function EndingsScreen() {
  const { endings } = useSave()
  const goBack = useGoBack()
  const found = endings.toReversed().flatMap(id => ENDINGS.filter(ending => ending.id === id))
  const left = ENDINGS.filter(ending => !endings.includes(ending.id))

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Endings" onBack={goBack} />
      <ScreenBody>
        <p className="mb-3.5 text-balance text-center text-base leading-snug">{scoreInWords(found.length, left.length)}</p>
        <ul className="grid grid-cols-2 gap-3">
          {found.map((ending, index) => <Found key={ending.id} ending={ending} index={index} />)}
          {left.map(ending => <Hint key={ending.id} ending={ending} />)}
        </ul>
      </ScreenBody>
    </Screen>
  )
}
