import type { Line } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import type { BigDayPageProps } from '../page-props'
import { feteGame, feteWaves } from '@ld/little-fixing-core'
import { useEffect, useState } from 'react'
import { BearStall } from './BearStall'
import { CushionStall } from './CushionStall'
import { HooplaStall } from './HooplaStall'
import { ALL_DONE, STALL_NAMES } from './words'

type StallId = feteGame.StallId
const { howItWent, isStall, nextStall, rosettesOf, STALLS } = feteGame

/** What each stall is given. */
export interface StallProps extends Pick<BigDayPageProps, 'save' | 'style' | 'isCalm'> {
  /** The rings are yours, and not Mrs Lall’s bangles. */
  isYours: boolean
  rosettes: feteGame.Rosettes
  /** You have had your go here. Say it as soon as it is settled, before anything has finished moving. */
  settle: (how: 'won' | 'lost') => void
  /** Whoever is at the next stall along, waving. Nobody, once you have been to all three. */
  wave: Line | null
  /** What the button says once you are done here, and what it does. */
  onward: string
  go: () => void
  /** The × in the corner. You can come back: what you have done so far is pinned up. */
  leave: () => void
}

const PAGES: Record<StallId, (props: StallProps) => ReactNode> = { length: CushionStall, hoopla: HooplaStall, bear: BearStall }

/**
 * The Fete: three stalls, in any order, with a rosette at each. You can wander off between them, and there is nothing to lose
 * by it. It is over when you have had your go at all three, or when you go to bed.
 */
export function FetePage({ save, thing, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const rosettes = rosettesOf(save)
  const [at, setAt] = useState<StallId>(() => nextStall(rosettes, isStall(thing) ? thing : undefined) ?? STALLS[0])
  const [wasOver] = useState(() => nextStall(rosettes) === null)
  const others: feteGame.Rosettes = { ...rosettes, [at]: rosettes[at] ?? 'lost' }
  const next = nextStall(others, at)

  // The phone was put down after the last of them, and before Mrs Lall had seen.
  useEffect(() => {
    if (wasOver)
      done(howItWent(rosettes))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wasOver])

  const go = () => next ? setAt(next) : done(howItWent(rosettes))
  const Stall = PAGES[at]
  return (
    <Stall
      key={at}
      save={save}
      style={style}
      isCalm={isCalm}
      isYours={brought !== null}
      rosettes={rosettes}
      settle={how => soFar(howItWent({ ...rosettes, [at]: how }))}
      wave={next && feteWaves[next]}
      onward={next ? STALL_NAMES[next].go : ALL_DONE}
      go={go}
      leave={rosettes[at] && !next ? go : leave}
    />
  )
}
