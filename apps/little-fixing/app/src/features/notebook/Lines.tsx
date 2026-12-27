import type { ReactNode } from 'react'
import type { SetRow } from './set-words'

/**
 * A list on ruled paper. What you have not come across yet is a line with nothing on it, so you can see how much there is
 * to come and never what it will be. Read out, the empty ones are one line that says how many.
 */
export function Lines({ label, rows, toCome, picture }: {
  label: string
  rows: SetRow[]
  toCome: number
  /** What goes in front of one of them. */
  picture: (row: SetRow) => ReactNode
}) {
  return (
    <ul className="lf-lines" aria-label={label}>
      {rows.map(row => (
        <li key={row.id}>
          {picture(row)}
          <span className="min-w-0 flex-1">{row.name}</span>
          <span className={`text-sm ${row.isRight ? 'text-primary' : 'text-clue'}`}>{row.how}</span>
        </li>
      ))}
      {Array.from({ length: toCome }, (_, index) => <li key={index} aria-hidden="true" />)}
      {toCome > 0 ? <li className="sr-only">{`${toCome} ${rows.length > 0 ? 'more ' : ''}that nobody has mentioned yet.`}</li> : null}
    </ul>
  )
}

/** A line of writing, or the line without the writing. */
export const Words = ({ words }: { words: string | null }) => words ? <p>{words}</p> : <p className="lf-blank-line" aria-label="Nothing written here yet" role="img" />
