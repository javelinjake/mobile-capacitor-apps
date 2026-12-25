import type { Look } from '@ld/mother-dough-core'
import { useGoBack } from '@ld/app-kit/router'
import { dressHim, lookById, LOOKS, SOLD_LOOKS } from '@ld/mother-dough-core'
import { useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { BUY_JARS } from '@/lib/places'
import { game, useHim } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'

const wordFor = (count: number) => count === 11 ? 'Eleven' : String(count)

/** What he wears. Every one that is owned can be put on, and the rest are one purchase. */
export function JarsScreen() {
  const { look, ownsJars } = useHim()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const mine = LOOKS.filter(({ free }) => free || ownsJars)
  const { name, note } = lookById(look)
  const isForSale = shopMode() !== 'none'

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Jars and cloths" onBack={goBack} />
      <ScreenBody className="gap-4">
        <p role="status" className="text-[1.0625rem] font-bold">{`${name}. ${note}.`}</p>
        <Shelf looks={mine} wearing={look} onPick={({ id }) => game.change(save => dressHim(save, id))} />
        {ownsJars
          ? null
          : (
              <section aria-label="In the set" className="mt-2 flex flex-col gap-4">
                <h2 className="text-[1.375rem]">{isForSale ? `${wordFor(SOLD_LOOKS.length)} more in the set` : `${wordFor(SOLD_LOOKS.length)} more in the app`}</h2>
                {isForSale
                  ? <Shelf looks={SOLD_LOOKS} onPick={() => void navigate(BUY_JARS)} />
                  : <p className="text-[1.0625rem] leading-snug">A tin, a teapot, a football sock over the top. They’re sold on your phone’s own store, so they’re only in the app.</p>}
              </section>
            )}
      </ScreenBody>
    </Screen>
  )
}

function Shelf({ looks, wearing, onPick }: { looks: readonly Look[], wearing?: string, onPick: (look: Look) => void }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5">
      {looks.map(look => (
        <li key={look.id}>
          <button
            type="button"
            aria-pressed={wearing === undefined ? undefined : wearing === look.id}
            aria-label={wearing === undefined ? `${look.name}, in the set` : look.name}
            className={`flex h-38 w-full flex-col items-center justify-end gap-2 rounded-[1.25rem] px-1 pb-2.5 pt-5 ${wearing === look.id ? 'bg-check outline-4 -outline-offset-4 outline-jam' : wearing === undefined ? 'bg-check/40' : 'bg-check/60'}`}
            onClick={() => onPick(look)}
          >
            <Jar look={look.id} level={0.8} mood="rising" className="min-h-0 w-20 flex-1" />
            <span className="flex h-9 items-center text-center text-[0.9375rem] font-extrabold leading-tight">{look.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
