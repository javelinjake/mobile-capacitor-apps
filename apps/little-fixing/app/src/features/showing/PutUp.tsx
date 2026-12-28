import type { CSSProperties } from 'react'
import type { ToShow } from './words'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'

/**
 * A few places to put things, and everything that could go in one. Choose a place, then a thing, and it moves on to the
 * next empty place by itself, so filling it is one press each. The shelf in your room and Pat’s window are both this.
 */
export function PutUp({ title, places, things, about, look, style, onPut, onClose }: {
  title: string
  /** What is in each, by what the box calls it. */
  places: (string | null)[]
  things: ToShow[]
  /** One line on what it is for. */
  about: string
  /** What the places are painted as. */
  look: 'shelf' | 'window'
  style: CSSProperties
  onPut: (place: number, key: string | null) => void
  onClose: () => void
}) {
  const [chosen, choose] = useState(() => Math.max(0, places.indexOf(null)))
  const here = places[chosen] ?? null
  const nameOf = (key: string) => things.find(thing => thing.key === key)?.name ?? key
  const number = (place: number) => `Place ${place + 1}`

  function put(key: string) {
    if (key === here)
      return
    onPut(chosen, key)
    const after = places.map((other, place) => place === chosen ? key : other === key ? null : other)
    const next = after.indexOf(null)
    if (here === null && next !== -1)
      choose(next)
  }

  return (
    <Panel
      title={title}
      beside={`${places.filter(key => key !== null).length} of ${places.length}`}
      style={style}
      onClose={onClose}
      footer={(
        <>
          {/* It stays where it is when it is no use, so a keyboard on it is never left on nothing. */}
          <button type="button" className="btn btn-outline px-3" aria-disabled={here === null} onClick={() => here !== null && onPut(chosen, null)}>Take it down</button>
          <button type="button" className="btn btn-primary flex-1" onClick={onClose}>Done</button>
        </>
      )}
    >
      <p>{about}</p>
      <div className="lf-put-up" data-look={look}>
        <ul aria-label="Places" style={{ '--places': places.length } as CSSProperties}>
          {places.map((key, place) => (
            <li key={number(place)}>
              <button type="button" aria-label={`${number(place)}, ${key ? nameOf(key) : 'empty'}`} aria-current={place === chosen || undefined} onClick={() => choose(place)}>
                {key ? <Icon id={key} /> : null}
              </button>
            </li>
          ))}
        </ul>
        <p role="status">{here ? `${number(chosen)}. ${nameOf(here)}.` : `${number(chosen)}. Nothing yet. What would you like there?`}</p>
      </div>
      <ul className="lf-to-put-up" aria-label="What could go there">
        {things.map(({ key, name, about: from }) => {
          const place = places.indexOf(key)
          return (
            <li key={key}>
              <button type="button" className="lf-wanted" aria-current={place === chosen ? 'true' : undefined} onClick={() => put(key)}>
                <Icon id={key} />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg">{name}</span>
                  <span className="block text-sm">{from}</span>
                </span>
                {place === -1 ? null : <span className="text-sm">{place === chosen ? 'Here' : number(place)}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
