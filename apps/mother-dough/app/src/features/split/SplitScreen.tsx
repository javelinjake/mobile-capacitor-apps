import type { Gift } from '@ld/mother-dough-core'
import { useGoBack } from '@ld/app-kit/router'
import { describe, generationWords, quirkOf, stateNow } from '@ld/mother-dough-core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { ShareIcon } from '@/components/icons'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { useTime } from '@/lib/clock'
import { sayRefusal } from '@/lib/family/refusals'
import { useFamily, useSplit } from '@/lib/family/use-family'
import { haptics } from '@/lib/haptics'
import { HOME } from '@/lib/places'
import { useHim } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'
import { OnTheShelf, SendHim } from './SendHim'

/** Half of him, to somebody or to the shelf. Whoever gets it starts with his whole history. */
export function SplitScreen() {
  const { starter, look, roots } = useHim()
  const now = useTime()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const { family, isLost } = useFamily()
  const split = useSplit()
  const [given, setGiven] = useState<{ gift: Gift, to: 'friend' | 'shelf' } | null>(null)
  const isDoubled = stateNow(starter, now).mood === 'doubled'

  function give(to: 'friend' | 'shelf') {
    split.mutate(to, {
      onSuccess: (gift) => {
        playSound('pop')
        haptics.buzz('success')
        setGiven({ gift, to })
      },
    })
  }

  const goHome = () => void navigate(HOME, { replace: true })
  if (given)
    return given.to === 'friend' ? <SendHim gift={given.gift} onDone={goHome} /> : <OnTheShelf onDone={goHome} />

  const history = [
    `${generationWords(roots?.generation ?? 0)}.`,
    family && family.living > 1 ? `${family.living - 1} living relatives.` : '',
    `${quirkOf(starter.id)}.`,
  ].filter(Boolean).join(' ')

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Give half away" onBack={goBack} />
      <ScreenBody isOnlyWords className="gap-4">
        <section className="rounded-[1.625rem] bg-base-100 p-1 pb-5">
          <div className="gingham flex h-64 items-end justify-center rounded-[1.375rem] pt-8 short:h-44"><Jar look={look} level={0.8} mood="rising" name={starter.name} isLively className="h-full w-full pb-3" /></div>
          <h2 className="mt-4 px-4 text-[1.8125rem]">{`A piece of ${starter.name}`}</h2>
          <p className="mt-1.5 px-4 text-[1.0625rem] leading-snug">{history}</p>
        </section>
        <p className="px-1 text-[1.0625rem] leading-snug">Whoever opens it gets their own starter. It keeps his history and takes a new name.</p>
        {split.error ? <p role="alert" className="px-1 text-[1.0625rem] font-extrabold text-jam">{sayRefusal(split.error)}</p> : null}
      </ScreenBody>
      <ScreenActions>
        {isLost
          ? <p className="text-center text-[1.0625rem] font-bold">His family’s lost touch with him, so there’s no way to send a piece. The family page has more.</p>
          : isDoubled
            ? (
                <>
                  <button type="button" className="btn btn-primary btn-main" disabled={split.isPending} onClick={() => give('friend')}>
                    <ShareIcon />
                    Send him to someone
                  </button>
                  <button type="button" className="btn btn-plain" disabled={split.isPending} onClick={() => give('shelf')}>Leave him on the orphans’ shelf</button>
                  <p className="text-center text-base">Nobody opened it in a week? The half goes on the shelf for a stranger.</p>
                </>
              )
            : <p className="text-center text-[1.0625rem] font-bold">{`He has to double before there’s any to spare. ${describe(starter, now).title}. ${describe(starter, now).detail}.`}</p>}
      </ScreenActions>
    </Screen>
  )
}
