import type { KeyboardEvent, ReactNode } from 'react'
import type { Bench } from './skill-page'
import { MatPage } from '@/components/MatPage'

/** What every skill's page has in common. `skill-page.ts` says how it all goes together. */
export function BenchLayout({ bench, title, picture, saying, longest, isBegun, isOver = false, main, children, onKeyDown, onKeyUp }: {
  bench: Bench
  title: string
  /** It fills the mat. */
  picture: ReactNode
  saying: string
  /** The longest thing it can say. */
  longest: string
  /** You have started doing it yourself, so your own button is the main one. */
  isBegun: boolean
  /** It has come out however it came out, so there is no backing out of it. */
  isOver?: boolean
  /** Your main button. */
  main: ReactNode
  children?: ReactNode
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
  onKeyUp?: (event: KeyboardEvent<HTMLElement>) => void
}) {
  return (
    <MatPage
      title={title}
      picture={picture}
      saying={saying}
      longest={longest}
      style={bench.style}
      isCalm={bench.isCalm}
      onClose={bench.notNow}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      foot={(
        <>
          <button type="button" className={`btn btn-outline px-3 ${isOver ? 'invisible' : ''}`} onClick={bench.notNow}>Not now</button>
          {bench.usualWay && !isBegun
            ? <button type="button" className="btn btn-primary flex-1 px-1" onClick={bench.usualWay}>The usual way</button>
            : main}
        </>
      )}
    >
      {children}
    </MatPage>
  )
}
