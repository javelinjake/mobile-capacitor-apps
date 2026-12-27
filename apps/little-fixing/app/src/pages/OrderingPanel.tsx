import type { FinishId, PlasticId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { BLANK_SLIP, costsByVan, finishesByVan, orderPlaced, plasticsByVan, pounds, spoolsOn, village } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { HowMany } from '@/features/ordering/HowMany'
import { alreadyOrdered, billWords, broughtBy, changed, finishWords, left, orderButton, priceWords, whenItComes } from '@/features/ordering/words'
import { useKeptRoom } from '@/lib/use-kept-room'

/** One of Pat’s slips: what you would like the van to bring, what it comes to, and when it will be on your step. */
export function OrderingPanel({ shown: { save }, style, play }: PageProps<'ordering'>) {
  const [slip, setSlip] = useState(BLANK_SLIP)
  const change = (what: { plastic: PlasticId } | { finish: FinishId }) => (by: 1 | -1) => setSlip(before => changed(village, before, what, by))
  const isFull = spoolsOn(slip) >= village.rules.deliveries.mostSpools
  const { words, under, isReady } = orderButton(village, save, slip)
  const finishes = finishesByVan(village, save)
  const bill = useRef<HTMLParagraphElement>(null)
  useKeptRoom(bill, slip)
  return (
    <Panel
      title={broughtBy(save)}
      beside={pounds(save.cash)}
      style={style}
      onClose={play.closePage}
      footer={(
        <div className="flex w-full flex-col gap-1.5">
          <p ref={bill} className="lf-said">{billWords(village, save, slip)}</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline px-2.5" onClick={play.closePage}>Not now</button>
            <button type="button" className="btn btn-primary lf-go flex-1" disabled={!isReady} onClick={() => play.act(before => orderPlaced(village, before, slip))}>
              <span>{words}</span>
              {' '}
              <span className="text-sm">{under}</span>
            </button>
          </div>
        </div>
      )}
    >
      <div>
        <p className="lf-why">{whenItComes(village, save)}</p>
        {alreadyOrdered(village, save).map(({ id, words: line }) => <p key={id} className="mt-1.5 text-sm text-primary">{line}</p>)}
      </div>
      <section>
        <h2 className="sr-only">Plastic</h2>
        <ul>
          {plasticsByVan(village, save).map(({ id }) => (
            <HowMany
              key={id}
              icon={`spool-${id}`}
              name={id}
              have={left(save.spools[id])}
              costs={priceWords(costsByVan(village, id), village, id)}
              count={slip.spools[id] ?? 0}
              isFull={isFull}
              onChange={change({ plastic: id })}
            />
          ))}
        </ul>
      </section>
      {finishes.length > 0
        ? (
            <section>
              <h2 className="text-xl text-primary">For the stall</h2>
              <p className="text-sm">{`PLA with a look of its own. ${village.rules.finishes.printsInASpool} prints a spool, and never for a repair.`}</p>
              <ul>
                {finishes.map(({ id, name }) => (
                  <HowMany
                    key={id}
                    icon={`spool-${id}`}
                    name={name}
                    have={left(save.finishes[id])}
                    costs={finishWords(village, id)}
                    count={slip.finishes[id] ?? 0}
                    isFull={isFull}
                    onChange={change({ finish: id })}
                  />
                ))}
              </ul>
            </section>
          )
        : null}
    </Panel>
  )
}
