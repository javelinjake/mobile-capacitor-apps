import type { PageProps } from '@/components/page-props'
import { blankLines, BOOK, book, bookOpened, bookSays, bookShells, bookShellWords, bookWords, howFull, noTopWords, STILL_CHANGES, village, whereNext } from '@ld/little-fixing-core'
import { useEffect } from 'react'
import { Panel } from '@/components/Panel'
import { LittleHandheld } from '@/features/phone/LittleHandheld'

/** The page that adds everything up: how much of each thing, what it is all for, and what has come of it so far. */
export function BookPanel({ shown: { save }, style, play }: PageProps<'book'>) {
  const { lines, done, of, noTop } = book(village, save)
  const full = howFull(village, save)
  const { title, says } = bookSays[full]
  const blank = lines.filter(({ isBlank }) => isBlank).length
  // Once it has been full, whatever is not is what you came to see, so it is at the top.
  const shown = lines.filter(({ isBlank }) => !isBlank)
  const inOrder = full === 'more-now' || full === 'come-loose' ? shown.toSorted((one, other) => Number(one.done >= one.of) - Number(other.done >= other.of)) : shown
  const { act } = play
  // Whatever it says is yours is yours for good from here on.
  useEffect(() => act(before => bookOpened(village, before), true), [act])

  return (
    <Panel
      title={BOOK}
      beside={`${done} of ${of}`}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={() => play.open({ kind: 'shells' })}>Shells</button>
          <button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Close</button>
        </>
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl">{title}</h2>
        {says.map(words => <p key={words}>{words}</p>)}
        {full === 'full' ? <ul className="lf-book-changes">{STILL_CHANGES.map(words => <li key={words}>{words}</li>)}</ul> : null}
      </div>
      <ul className="lf-book-shells" aria-label="What it gives you">
        {bookShells(village, save).map(({ id, at, isYours }) => (
          <li key={id}>
            <LittleHandheld shell={id} />
            <p className="leading-none">{bookShellWords[id].name}</p>
            <p className={`text-sm leading-none ${isYours ? 'text-primary' : 'text-base-content/80'}`}>{isYours ? 'Yours' : `At ${at}`}</p>
          </li>
        ))}
      </ul>
      <ul className="lf-book-lines" aria-label="Everything there is">
        {inOrder.map(({ id, done: soFar, of: all }) => {
          const { name, gives, full: whenFull } = bookWords[id]
          const isFull = soFar >= all
          return (
            <li key={id}>
              <h3 className="text-xl">{name}</h3>
              <p className={isFull ? 'text-primary' : undefined}>{isFull ? `All ${all}` : `${soFar} of ${all}`}</p>
              <p className="text-base-content/80">{isFull ? whenFull : gives}</p>
              {isFull ? null : <p>{whereNext(village, save, id)}</p>}
            </li>
          )
        })}
        {noTop.map(({ id, done: soFar }) => (
          <li key={id}>
            <h3 className="text-xl">{noTopWords[id].name}</h3>
            <p>{soFar}</p>
            <p className="text-base-content/80">{noTopWords[id].why}</p>
          </li>
        ))}
      </ul>
      {blank > 0 ? <p>{blankLines(blank)}</p> : null}
    </Panel>
  )
}
