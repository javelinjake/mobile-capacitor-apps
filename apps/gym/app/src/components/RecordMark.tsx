import type { ReactNode } from 'react'

/** The stamp for a personal record. The word carries it; the colour only helps. */
export function RecordMark({ children = 'Record' }: { children?: ReactNode }) {
  return <span className="record-mark measure">{children}</span>
}
