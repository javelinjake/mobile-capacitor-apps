import type { Lay } from '@ld/little-fixing-core'
import type { SkillPageProps } from '../skill-page'
import { LAY_NAMES, LAYS, litLays, lying, waySkill } from '@ld/little-fixing-core'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { WayPicture } from './WayPicture'
import { foundOut, LONGEST, pictureOf, sayingFor, TITLE } from './words'

/**
 * Which way up to print it. You turn the part over on the bed and put it down one of three ways. The layers stay level
 * whatever you do, so what changes is how they lie to the arrow, and whether it leans out over nothing.
 */
export function WayPage({ bench }: SkillPageProps) {
  const { start, knack, isCalm } = bench
  const { id } = start.part
  const [state, setState] = useState(() => waySkill.begin(start))
  /** How many you have bent, and whether the last thing you did was bend one. */
  const [bends, setBends] = useState(0)
  const [isBent, setIsBent] = useState(false)
  const { way, lay } = state
  const lit = litLays(way, knack)

  function layIt(next: Lay) {
    if (next === lay)
      return
    haptics.tick('light')
    sound.play('lay-down')
    setState(before => waySkill.move(before, { do: 'lay', lay: next }))
    setIsBent(false)
  }

  function bendOne() {
    if (!lay)
      return
    sound.play(lying(way, lay).holds ? 'springs-back' : 'ping')
    setState(before => waySkill.move(before, { do: 'bend' }))
    setIsBent(true)
    setBends(before => before + 1)
  }

  function settle() {
    const result = waySkill.result(waySkill.move(state, { do: 'settle' }))
    if (result)
      bench.finish(result)
  }

  return (
    <BenchLayout
      bench={bench}
      title={TITLE}
      picture={<WayPicture part={id} way={way} lay={lay} bends={bends} isCalm={isCalm} label={pictureOf(state, id)} onLay={layIt} />}
      saying={sayingFor(state, knack, isBent)}
      longest={LONGEST}
      isBegun={lay !== null}
      main={<button type="button" className="btn btn-primary flex-1 px-1" disabled={lay === null} onClick={settle}>That’ll do</button>}
    >
      <fieldset className="lf-lays">
        <legend className="sr-only">Which way up to print it</legend>
        {LAYS.map((one) => {
          const found = foundOut(state, one)
          const isLit = lit.includes(one)
          return (
            <label key={one} className="lf-choice lf-gap" data-lit={isLit || undefined}>
              <input type="radio" name="lay" className="sr-only" checked={lay === one} onChange={() => layIt(one)} />
              <span className="lf-lay">{LAY_NAMES[one]}</span>
              <span className="min-h-[1em] text-sm leading-none">{found}</span>
              {isLit ? <span className="sr-only">, lit</span> : null}
            </label>
          )
        })}
      </fieldset>
      <button type="button" className="btn btn-outline min-h-11 shrink-0 px-3" disabled={lay === null} onClick={bendOne}>Bend one and see</button>
    </BenchLayout>
  )
}
