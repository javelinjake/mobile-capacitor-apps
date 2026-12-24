import type { Cabinet, Game } from '@ld/treble-top-core'
import type { ReactNode } from 'react'
import { DARTS, landlordById, landlordOf, matById, MATCHES_IN_A_RUN, newIn, sayMat, sayShort, sayWhereItEnded } from '@ld/treble-top-core'
import { BeerMat } from '@/components/art/BeerMat'
import { Dart } from '@/components/art/Dart'
import { Face } from '@/components/art/Face'
import { PartHeading, Screen, ScreenActions, ScreenBody } from '@/components/Screen'

interface OverScreenProps {
  game: Game
  /** The cabinet as it was when the run started, to say what’s new. */
  cabinetBefore: Cabinet
  best: number
  /** What to do next. */
  next: { label: string, onPress: () => void }
  onHome: () => void
}

/** The end of a run, won or lost: how close it was, what was carried and what is new. */
export function OverScreen({ game, cabinetBefore, best, next, onHome }: OverScreenProps) {
  const { run, match } = game
  const isWon = game.stage === 'won'
  const landlord = landlordOf(run)
  return (
    <Screen onBack={onHome}>
      <ScreenBody isOnlyWords className="gap-5 short:gap-3">
        <div style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
          <h1 className="big-words text-[1.625rem] leading-[1.1]">{isWon ? 'Nine matches, no defeats' : 'Barred for the night'}</h1>
          <p className="mt-1 text-lg text-soft">{isWon ? 'All three pubs beaten. They’re putting your name on the wall.' : sayWhereItEnded(run)}</p>
        </div>
        <section aria-label="The last match" className="flex min-h-[9.375rem] items-center gap-4 rounded-box bg-panel px-[1.125rem] py-4 short:min-h-0">
          {landlord ? <Face landlord={landlord.id} className="h-[6.75rem] w-[6.75rem] short:h-20 short:w-20" /> : null}
          <div>
            <p className="big-words ld-tabular text-[3.125rem] leading-none text-gold">{match.score}</p>
            <p className="mt-1.5 text-lg font-semibold">{isWon ? `of ${match.target}. That’ll do.` : `of ${match.target}. ${sayShort(match)}`}</p>
          </div>
        </section>
        {run.mats.length > 0
          ? (
              <section>
                <PartHeading>What you carried</PartHeading>
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {run.mats.map(id => (
                    <li key={id}>
                      <BeerMat mat={id} className="h-[3.75rem] w-[3.75rem] short:h-12 short:w-12" />
                      <span className="sr-only">{matById(id).name}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )
          : null}
        <WhatsNew game={game} cabinetBefore={cabinetBefore} />
        <dl className="flex flex-col gap-2 text-lg font-semibold">
          <div className="flex justify-between">
            <dt>Best run</dt>
            <dd>{`${best} of ${MATCHES_IN_A_RUN}`}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Treble 20s this run</dt>
            <dd>{game.trebleTwenties}</dd>
          </div>
        </dl>
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-main w-full" onClick={next.onPress}>{next.label}</button>
        <button type="button" className="btn btn-ghost btn-words mt-1 w-full" onClick={onHome}>Home</button>
      </ScreenActions>
    </Screen>
  )
}

/** What this run put in the cabinet. Nothing at all when it put nothing there. */
function WhatsNew({ game, cabinetBefore }: { game: Game, cabinetBefore: Cabinet }) {
  const { mats, landlords, darts } = newIn(cabinetBefore, game)
  if (mats.length + landlords.length + darts.length === 0)
    return null
  return (
    <section>
      <PartHeading>New in the cabinet</PartHeading>
      <ul className="mt-2.5 flex flex-col gap-2">
        {landlords.map(id => (
          <NewThing key={id} name={landlordById(id).name} text="Beaten, and on the wall" picture={<Face landlord={id} className="h-14 w-14" />} />
        ))}
        {DARTS.filter(({ id }) => darts.includes(id)).map(({ id, name }) => (
          <NewThing key={id} name={`${name} darts`} text="A pub won without a miss" picture={<Dart darts={id} className="h-14 w-14" />} />
        ))}
        {mats.map(id => (
          <NewThing key={id} name={matById(id).name} text={sayMat(id, game.run.mats)} picture={<BeerMat mat={id} className="h-14 w-14" />} />
        ))}
      </ul>
    </section>
  )
}

function NewThing({ name, text, picture }: { name: string, text: string, picture: ReactNode }) {
  return (
    <li className="flex items-center gap-3.5 rounded-field bg-cream px-4 py-3 text-ink">
      {picture}
      <div className="min-w-0">
        <p className="text-[1.1875rem] font-bold">{name}</p>
        <p>{text}</p>
      </div>
    </li>
  )
}
