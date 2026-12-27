import type { BigDayPageProps } from '../page-props'
import { marrowGame as game, halfDone } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Measuring } from './Measuring'
import { Rosettes } from './Rosettes'

/**
 * The Marrow Show. Six marrows, a pair of callipers and a notebook, and nothing to say which two have been helped but the
 * numbers. Then three rosettes, and the only question that is not about marrows: whether to tell anybody.
 */
export function MarrowShowPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  // Whoever was found out last year says so once, and by then this year is what the save remembers.
  const [show] = useState(() => game.showFor(save))
  const [lastYear] = useState(() => game.remembered(save))
  const [begun] = useState(() => game.fromBookmark(halfDone(save, 'marrow-show')?.bookmark))
  const [notebook, setNotebook] = useState(begun.notebook)
  const [at, setAt] = useState(() => Math.max(0, begun.notebook.done.findIndex(has => has.length < game.MEASURES.length)))
  const [isMeasuring, setMeasuring] = useState(begun.rosettes.length === 0)
  const page = { save, show, notebook, style, isCalm }

  if (!isMeasuring)
    return <Rosettes {...page} pinned={begun.rosettes} soFar={soFar} done={done} leave={leave} back={() => setMeasuring(true)} />
  return (
    <Measuring
      {...page}
      at={at}
      walk={setAt}
      lastYear={lastYear}
      hasLongJaws={brought !== null}
      write={(next) => {
        soFar(game.LEFT, { bookmark: game.asBookmark(next) })
        setNotebook(next)
      }}
      toTheRosettes={() => setMeasuring(false)}
      leave={leave}
    />
  )
}
