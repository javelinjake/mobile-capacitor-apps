import type { Gift, Relative } from '@ld/mother-dough-core'
import { useGoBack } from '@ld/app-kit/router'
import { factsAbout, founderById, sayFacts, townName, treeAround } from '@ld/mother-dough-core'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { useTime } from '@/lib/clock'
import { useFamily } from '@/lib/family/use-family'
import { FAMILY, familyAround, HOME, SPLIT } from '@/lib/places'
import { useHim } from '@/lib/save/game'
import { GiftSheet } from './GiftSheet'
import { LostTouch } from './LostTouch'
import { RelativeSheet } from './RelativeSheet'
import { Tree } from './Tree'

/** Where he came from, and everybody he has turned into. */
export function FamilyScreen() {
  const [params] = useSearchParams()
  const around = params.get('around')
  const { starter } = useHim()
  const now = useTime()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const { family, isLost, isLoading, isStale, retry } = useFamily()
  const [relative, setRelative] = useState<Relative | null>(null)
  const [gift, setGift] = useState<Gift | null>(null)

  if (isLost)
    return <LostTouch onBack={goBack} />

  const focus = around && family?.index.byId.has(around) ? around : family?.mine
  const view = family && focus ? treeAround(family.index, focus) : null
  const isMine = focus === family?.mine

  return (
    <Screen onBack={goBack}>
      <TitleBar title={isMine ? 'The family' : 'His side of it'} onBack={goBack} />
      <ScreenBody className="gap-4">
        {family && view
          ? (
              <>
                {view.founder
                  ? (
                      <button type="button" className="btn btn-plain self-center rounded-full px-5 text-base" onClick={() => setRelative(view.founder!.relative)}>
                        {`${sayFounder(view.founder.relative)}, ${view.founder.between === 1 ? 'one split' : `${view.founder.between} splits`} further up`}
                      </button>
                    )
                  : null}
                <Tree view={view} waiting={isMine ? family.waiting : []} onRelative={setRelative} onGift={setGift} />
                <Facts living={family.living} facts={factsAbout(family.relatives, now)} />
                {isStale ? <p className="text-center text-base font-bold">This is how they were last time. Couldn’t reach them just now.</p> : null}
              </>
            )
          : isLoading
            ? <p role="status" className="my-auto text-center text-xl font-extrabold">Gathering everybody</p>
            : (
                <div className="my-auto flex flex-col items-center gap-4 text-center">
                  <p className="text-xl font-extrabold">Couldn’t reach the family</p>
                  <p className="text-[1.0625rem]">{`${starter.name}’s fine here. The rest of them need signal.`}</p>
                  <button type="button" className="btn btn-plain px-8" onClick={retry}>Try again</button>
                </div>
              )}
      </ScreenBody>
      <ScreenActions>
        {isMine || !family
          ? <button type="button" className="btn btn-primary btn-main" onClick={() => void navigate(SPLIT)}>Add someone</button>
          : <button type="button" className="btn btn-primary btn-main" onClick={() => void navigate(FAMILY, { replace: true })}>{`Back to ${starter.name}`}</button>}
      </ScreenActions>
      <RelativeSheet
        relative={relative}
        isFocus={relative?.id === focus}
        onClose={() => setRelative(null)}
        onSeeTheirs={(id) => {
          setRelative(null)
          void navigate(id === family?.mine ? FAMILY : familyAround(id), { replace: !isMine })
        }}
        onGoHome={() => void navigate(HOME)}
      />
      <GiftSheet gift={gift} onClose={() => setGift(null)} />
    </Screen>
  )
}

function sayFounder({ founder }: Relative): string {
  if (!founder)
    return 'The first'
  const { owner, town } = founderById(founder)
  return `${owner} in ${townName(town)}`
}

function Facts({ living, facts }: { living: number, facts: ReturnType<typeof factsAbout> }) {
  const { headline, more } = sayFacts(living, facts)
  return (
    <section aria-label="The whole family" className="rounded-[1.25rem] bg-base-100 px-[1.125rem] py-3.5">
      <p className="text-[1.3125rem] font-extrabold leading-snug">{headline}</p>
      <p className="mt-0.5 text-[1.0625rem] leading-snug">{more}</p>
    </section>
  )
}
