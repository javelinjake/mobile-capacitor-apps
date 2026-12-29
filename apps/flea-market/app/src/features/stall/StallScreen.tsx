import type { ReactNode } from 'react'
import type { Stall } from './stall'
import { inPounds, nameOf, personById, scrapPrice, theThing, usualPrice } from '@ld/flea-market-core'
import { useCountUp } from '@ld/react-utils'
import { ConfirmDialog } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { ThingPicture } from '@/components/art/ThingPicture'
import { PauseIcon } from '@/components/icons'
import { COLUMN, Screen, TopBoard } from '@/components/Screen'
import { setPlaying } from '@/lib/playing'
import { useSave } from '@/lib/save/game'
import { Board } from './Board'
import { Customers } from './Customers'
import { pointAt } from './guide'
import { HaggleSheet, OutcomeSheet } from './HaggleSheet'
import { DragHand, TapHand } from './Hand'
import { useDrag } from './use-drag'
import { useStallScreen } from './use-stall-screen'
import { aboutThing, whatNext } from './words'

/** Worth asking about before the scrap man has it. */
const WORTH_ASKING = 20

interface StallScreenProps {
  stall: Stall
  onBack: () => void
  onPackUp: () => void
  /** What packing up means, for the question about it. */
  packing: { isDay: boolean, body: string }
  /** The end of the day, over the top of everything. */
  children?: ReactNode
}

/** A market day: three customers, your stall, and the van. */
export function StallScreen({ stall, onBack, onPackUp, packing, children }: StallScreenProps) {
  const { view } = stall
  const { settings, soldTo } = useSave()
  const screen = useStallScreen(stall)
  const drag = useDrag(screen.drop, screen.lift)
  const [asking, setAsking] = useState<'pack' | 'scrap' | null>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const { picked, note, haggling, outcome } = screen
  const thing = picked === null ? null : view.board[picked] ?? null
  const lifted = drag.from === null ? null : view.board[drag.from] ?? null
  const isBusy = haggling !== null || outcome !== null || asking !== null || children !== undefined
  const pointing = isBusy || stall.isFair || drag.from !== null ? null : pointAt(view, stall)
  // The money goes up once the sheet is out of the way, where it can be seen.
  const counted = useCountUp(isBusy ? 0 : view.takings, { ms: 600 })
  const takings = isBusy || counted === 0 ? view.takings : counted

  useEffect(() => {
    setPlaying(true)
    return () => setPlaying(false)
  }, [])

  function finish() {
    screen.finish()
    // Whoever was being talked to has gone, so there is nothing to give the keyboard back to.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body)
        nextButton.current?.focus({ preventScroll: true })
    })
  }

  const line = note || (thing ? aboutThing(thing) : whatNext(view, stall))

  return (
    <Screen onBack={onBack}>
      <TopBoard>
        <h1 className="big-words min-w-0 flex-1 truncate pl-2 text-[1.75rem]">{stall.title}</h1>
        <p key={view.sold} className="takings text-[1.4375rem] font-bold tabular-nums">
          <span className="only-said">Takings </span>
          {inPounds(takings)}
        </p>
        <button type="button" className="btn h-12 min-h-0 w-12 shrink-0 bg-awning-dark p-0 text-cream" aria-label="Pause" onClick={onBack}><PauseIcon /></button>
      </TopBoard>
      <main className={`${COLUMN} relative flex min-h-0 flex-1 flex-col`}>
        <Customers here={view.here} hasNames={settings.names} neverLeave={settings.nobodyLeaves && !stall.isFair} over={drag.over} onMeet={place => drag.wasDrag() || screen.meet(place)} />
        <div className="stall-table">
          <div className="relative">
            <Board view={view} picked={picked} fresh={screen.fresh} hasNames={settings.names} drag={drag} onTap={at => drag.wasDrag() || screen.tapSpace(at)} />
            {pointing?.kind === 'pair' ? <DragHand from={pointing.from} to={pointing.to} /> : null}
            {pointing?.kind === 'customer' ? <TapHand className={`-top-12 h-16 w-16 ${['left-[14%]', 'left-[48%]', 'left-[80%]'][pointing.place]}`} /> : null}
          </div>
        </div>
        <div className="shrink-0 px-4 pb-4 short:pb-2.5">
          <p role="status" className="mx-auto flex min-h-[3.125rem] items-center justify-center text-balance text-center text-[1.125rem] font-semibold leading-tight short:min-h-[2.75rem] short:text-base">{line}</p>
          <div className="relative mt-2 flex flex-col gap-2.5 short:mt-1 short:flex-row short:gap-2">
            <button ref={nextButton} type="button" className="btn btn-primary btn-main h-[4.625rem] flex-col gap-0.5 px-2 short:h-14 short:min-h-0 short:flex-[2] short:text-[1.0625rem]" disabled={view.van < 1} onClick={screen.getOneOut}>
              {view.van < 1 ? 'Van’s empty' : 'Get the next thing out'}
              {view.van < 1 ? null : <span className="text-[1.0625rem] font-medium short:text-[0.9375rem]">{`${view.van} left in the van`}</span>}
            </button>
            {/* These two are one button to the browser, so a double tap could scrap a thing and then pack up. */}
            {thing && picked !== null
              ? <button type="button" className="btn bg-base-100 px-2 text-quiet short:flex-1 short:text-base" data-one-tap onClick={() => usualPrice(thing) >= WORTH_ASKING ? setAsking('scrap') : screen.scrap(picked)}>{`Scrap it, ${inPounds(scrapPrice(thing))}`}</button>
              : (
                  <button type="button" className={`btn gap-1 px-2 short:flex-1 short:text-base ${view.van < 1 ? 'btn-primary' : 'bg-base-100 text-quiet'}`} data-one-tap onClick={() => view.van > 0 || stall.isFair ? setAsking('pack') : onPackUp()}>
                    Pack up
                    {packing.isDay ? <span className="short:hidden"> for the day</span> : null}
                  </button>
                )}
            {pointing?.kind === 'van' ? <TapHand className="bottom-[55%] right-4 h-16 w-16 short:right-[45%]" /> : null}
          </div>
        </div>
      </main>
      <div ref={drag.ghost} aria-hidden="true" className={`thing-lifted ${lifted ? '' : 'hidden'}`}>{lifted ? <ThingPicture thing={lifted} className="h-full w-full" /> : null}</div>

      {haggling
        ? (
            <HaggleSheet
              key={haggling.customer.id}
              customer={haggling.customer}
              isKnown={(soldTo[haggling.customer.who] ?? 0) > 0}
              hasButtons={settings.buttons}
              onAsk={screen.ask}
              onTake={screen.take}
              onLeave={screen.leave}
            />
          )
        : null}
      {outcome ? <OutcomeSheet outcome={outcome} tellsMore={settings.wouldHavePaid} onDone={finish} /> : null}
      <ConfirmDialog
        open={asking === 'pack'}
        title={view.van > 0 ? `Pack up with ${view.van} left in the van?` : 'Pack up?'}
        body={packing.body}
        confirmLabel="Pack up"
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          setAsking(null)
          onPackUp()
        }}
      />
      <ConfirmDialog
        open={asking === 'scrap' && thing !== null}
        title={thing ? `Scrap the ${theThing(thing)}?` : ''}
        body={thing ? `${nameOf(thing)}s usually go for ${inPounds(usualPrice(thing))}. The scrap man gives you ${inPounds(scrapPrice(thing))}.` : ''}
        confirmLabel="Scrap it"
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          setAsking(null)
          if (picked !== null)
            screen.scrap(picked)
        }}
      />
      {children}
      {/* So that a screen reader hears who has turned up. */}
      <p className="only-said" aria-live="polite">{view.here.map(customer => customer ? personById(customer.who).name : '').filter(Boolean).join(', ')}</p>
    </Screen>
  )
}
