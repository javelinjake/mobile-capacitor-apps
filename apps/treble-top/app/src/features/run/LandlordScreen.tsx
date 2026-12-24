import type { Game } from '@ld/treble-top-core'
import { landlordOf, matById, pubOf, sayTarget } from '@ld/treble-top-core'
import { BeerMat } from '@/components/art/BeerMat'
import { Face } from '@/components/art/Face'
import { PartHeading, Screen, ScreenActions, ScreenBody } from '@/components/Screen'

/** The house rule, before it bites. */
export function LandlordScreen({ game, onStepUp, onLeave }: { game: Game, onStepUp: () => void, onLeave: () => void }) {
  const { run } = game
  const landlord = landlordOf(run)
  if (!landlord)
    return null
  return (
    <Screen onBack={onLeave}>
      <ScreenBody isOnlyWords>
        <div style={{ paddingTop: 'calc(var(--safe-top) + 0.625rem)' }}>
          <p className="text-[1.0625rem] font-semibold text-soft">{`${pubOf(run.match).name}, last match`}</p>
          <h1 className="big-words mt-1 text-4xl leading-[1.1]">{landlord.name}</h1>
        </div>
        <Face landlord={landlord.id} className="mx-auto mt-4 h-[12.5rem] w-[12.5rem] short:mt-2 short:h-32 short:w-32" />
        <blockquote className="relative mt-5 rounded-box bg-cream px-5 py-4 text-center text-[1.3125rem] font-semibold leading-snug text-ink short:mt-3 short:py-2.5 short:text-lg">
          <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 bg-cream" />
          <span className="relative">{`“${landlord.says}”`}</span>
        </blockquote>
        <div className="mt-5 flex flex-col gap-4 short:mt-3 short:gap-2.5">
          <div>
            <PartHeading>House rule</PartHeading>
            <p className="mt-1 text-xl font-semibold">{landlord.rule}</p>
          </div>
          <div>
            <PartHeading>Target</PartHeading>
            <p className="mt-1 text-xl font-semibold">{sayTarget(run)}</p>
          </div>
          <div>
            <PartHeading>Your mats</PartHeading>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {run.mats.map(id => (
                <li key={id}>
                  <BeerMat mat={id} className="h-11 w-11" />
                  <span className="sr-only">{matById(id).name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-main w-full" onClick={onStepUp}>Step up to the oche</button>
      </ScreenActions>
    </Screen>
  )
}
