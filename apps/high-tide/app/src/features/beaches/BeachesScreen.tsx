import type { Beach, BeachGroup } from '@ld/high-tide-core'
import { currentBeach, FREE_BEACHES, GROUPS, isGroupOpen, numberOf, starsIn } from '@ld/high-tide-core'
import { useToast } from '@ld/ui'
import { useNavigate } from 'react-router'
import { BackIcon, OnIcon } from '@/components/icons'
import { Screen, ScreenBody } from '@/components/Screen'
import { beachPlace, HOME, morePlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { shopMode, useOffer } from '@/lib/services/shop'
import { BeachTile } from './BeachTile'

/** The edge of the sea along the top. */
function Shore() {
  return (
    <svg viewBox="0 0 390 50" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full -mt-px h-10 w-full">
      <path d="M0 0H390V32C350 10 310 44 262 26C214 8 180 48 130 26C86 8 44 6 0 24Z" className="fill-sand-wet" transform="translate(0 9)" />
      <path d="M0 0H390V32C350 10 310 44 262 26C214 8 180 48 130 26C86 8 44 6 0 24Z" className="fill-sea-deep" />
      <path d="M390 32C350 10 310 44 262 26C214 8 180 48 130 26C86 8 44 6 0 24" className="fill-none stroke-white" strokeWidth="7" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

const ROW = 'flex min-h-[4.5rem] w-full items-center justify-between gap-3 border-t-[3px] border-sand-wet text-left'

/** Every beach there is, by group. Groups open with stars, except the forty more, which are bought. */
export function BeachesScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const toast = useToast()
  const offer = useOffer()
  const current = currentBeach(save)
  const goHome = () => void navigate(HOME)

  const open = (beach: Beach) => void navigate(beachPlace(beach.id))
  const sayWhyShut = (beach: Beach) => toast.push(`Beat beach ${numberOf(beach) - 1} first.`)
  const isShown = ({ opensAt }: BeachGroup) => opensAt !== 'bought' || save.unlocked

  return (
    <Screen background="bg-sand text-ink" onBack={goHome}>
      <header className="relative z-10 shrink-0 bg-sea-deep text-white" style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
        <div className="mx-auto flex w-full max-w-[34rem] items-center gap-1 px-1.5">
          <button type="button" className="btn btn-ghost h-12 w-12 shrink-0 p-0" aria-label="Back" onClick={goHome}><BackIcon /></button>
          <h1 className="text-3xl">Beaches</h1>
        </div>
        <Shore />
      </header>
      <ScreenBody className="specks gap-6 pt-14">
        {GROUPS.filter(isShown).map((group) => {
          const isOpen = isGroupOpen(save, group)
          return isOpen
            ? (
                <section key={group.id} aria-labelledby={group.id}>
                  <div className="mb-3 flex items-baseline justify-between gap-3">
                    <h2 id={group.id} className="text-[1.625rem]">{group.name}</h2>
                    <p className="text-[1.0625rem] font-bold">{`${starsIn(save, group.beaches)} of ${group.beaches.length * 3} stars`}</p>
                  </div>
                  <div className="grid grid-cols-5 gap-2.5">
                    {group.beaches.map(beach => <BeachTile key={beach.id} beach={beach} save={save} isCurrent={beach.id === current.id} onOpen={open} onShut={sayWhyShut} />)}
                  </div>
                </section>
              )
            : (
                <section key={group.id} className={`-mb-6 ${ROW}`}>
                  <h2 className="text-[1.625rem]">{group.name}</h2>
                  <p className="text-[1.0625rem] font-bold">{`Opens at ${group.opensAt} stars`}</p>
                </section>
              )
        })}
        {save.unlocked || shopMode() === 'none'
          ? null
          : (
              <button type="button" className={ROW} onClick={() => void navigate(morePlace('beaches'))}>
                <span className="font-big text-[1.625rem]">
                  Forty more
                  <span className="sr-only"> beaches, </span>
                </span>
                <span className="flex items-center gap-1 text-[1.0625rem] font-bold">
                  {offer?.price}
                  <OnIcon />
                </span>
              </button>
            )}
        <p className="sr-only">{`${FREE_BEACHES} beaches come with the game.`}</p>
      </ScreenBody>
    </Screen>
  )
}
