import type { marrowGame } from '@ld/little-fixing-core'
import type { BigDayPageProps } from '../page-props'
import { marrowGame as game } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Measuring } from './Measuring'
import { Rosettes } from './Rosettes'

/** What there is in your notebook: which numbers you have for each of them, and which have a question mark by them. */
export interface Notebook {
  done: readonly (readonly marrowGame.Measure[])[]
  marked: readonly number[]
}

/**
 * The Marrow Show. Six marrows, a pair of callipers and a notebook, and nothing to say which two have been helped but the
 * numbers. Then three rosettes, and the only question that is not about marrows: whether to tell anybody.
 */
export function MarrowShowPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  // Whoever was found out last year says so once, and by then this year is what the save remembers.
  const [show] = useState(() => game.showFor(save))
  const [lastYear] = useState(() => game.remembered(save))
  const [notebook, setNotebook] = useState<Notebook>({ done: show.map(() => []), marked: [] })
  const [at, setAt] = useState(0)
  const [isMeasuring, setMeasuring] = useState(true)
  const page = { save, show, notebook, style, isCalm }

  if (!isMeasuring)
    return <Rosettes {...page} soFar={soFar} done={done} leave={leave} back={() => setMeasuring(true)} />
  return (
    <Measuring
      {...page}
      at={at}
      walk={setAt}
      lastYear={lastYear}
      hasLongJaws={brought !== null}
      write={(next) => {
        soFar(game.LEFT)
        setNotebook(next)
      }}
      toTheRosettes={() => setMeasuring(false)}
      leave={leave}
    />
  )
}
