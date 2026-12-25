import type { PageProps } from '@/components/page-props'
import { placeBought, pounds, village, whyNotPlace } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'
import { capital, PLACE_WORDS, roomWords, whyNotPlaceWords } from '@/features/making/places'

/** Somewhere bigger to work: what it is, what it does for you, what it costs, and a yes or a no. */
export function PlacePanel({ page: { place }, shown: { save }, style, play }: PageProps<'place'>) {
  const { costs } = village.places.find(({ id }) => id === place)!
  const { name, what, gives } = PLACE_WORDS[place]
  const reason = whyNotPlace(village, save, place)
  const isYours = reason === 'got-it'
  return (
    <Panel
      title={reason ? capital(name) : `Buy ${name}?`}
      style={style}
      onClose={play.closePage}
      footer={reason
        ? <button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>All right</button>
        : (
            <>
              <button type="button" className="btn btn-outline px-3" onClick={play.closePage}>Not now</button>
              <button type="button" className="btn btn-primary flex-1" onClick={() => play.act(before => placeBought(village, before, place))}>{`Buy it, ${pounds(costs)}`}</button>
            </>
          )}
    >
      <p>{what}</p>
      {reason && reason !== 'money' ? <p className="lf-why">{whyNotPlaceWords(village, save, place, reason)}</p> : null}
      {isYours
        ? null
        : (
            <>
              <ul className="flex flex-col gap-1">
                <li>{roomWords(village, save, place)}</li>
                {gives ? <li>{gives}</li> : null}
                {reason ? null : <li>Your printers move in with you.</li>}
              </ul>
              <dl className="flex flex-wrap gap-2">
                <Fact name="It costs" is={pounds(costs)} />
                <Fact name="You have" is={pounds(save.cash)} />
                {reason === 'money' ? <Fact name="Short by" is={pounds(costs - save.cash)} /> : null}
              </dl>
            </>
          )}
    </Panel>
  )
}

function Fact({ name, is }: { name: string, is: string }) {
  return (
    <div className="grow rounded-box bg-base-200 px-2.5 py-1.5 whitespace-nowrap">
      <dt className="text-sm">{name}</dt>
      <dd className="text-lg">{is}</dd>
    </div>
  )
}
