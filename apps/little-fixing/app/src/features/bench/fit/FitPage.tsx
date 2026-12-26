import type { FitMove } from '@ld/little-fixing-core'
import type { SkillPageProps } from '../skill-page'
import type { Saying } from './words'
import { FIT_STOPS, fitSkill, ringMade, ringPlastic, village, whyNotRing } from '@ld/little-fixing-core'
import { useState } from 'react'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { FitPicture } from './FitPicture'
import { useWiggle } from './use-wiggle'
import { clueFor, LONGEST, LONGEST_NOTE, pictureOf, ringNote, sayingFor, titleFor } from './words'

/**
 * How much room to leave round a part: five stops, and the gap between the two of them on the mat. Whoever wants it says
 * how it is used, and that is all there is to go on, unless you print a ring and try it.
 */
export function FitPage({ bench }: SkillPageProps) {
  const { start, save, knack, isCalm, play } = bench
  const { id } = start.part
  const [state, setState] = useState(() => fitSkill.begin(start))
  const [saying, setSaying] = useState<Saying>('before')
  const { nudge, wiggle } = useWiggle(isCalm)
  const { stop, lit, crossed } = state
  const noRing = whyNotRing(village, save, id)

  function choose(to: number) {
    haptics.tick('light')
    sound.play(`fit-${to}`)
    setState(before => fitSkill.move(before, { do: 'choose', stop: to }))
    setSaying('like')
    wiggle()
  }

  function printRing() {
    if (noRing)
      return
    // What it costs comes off the save, and what it tells you goes on the page.
    play.act(before => ({ save: ringMade(village, before, id).save, says: [] }), true)
    sound.play('ring')
    setState(before => fitSkill.move(before, { do: 'ring' }))
    setSaying('ring')
  }

  function settle() {
    const settled: FitMove = { do: 'settle' }
    const result = fitSkill.result(fitSkill.move(state, settled))
    if (result)
      bench.finish(result)
  }

  return (
    <BenchLayout
      bench={bench}
      title={titleFor(id)}
      picture={<FitPicture part={id} stop={stop} nudge={nudge} hasRing={crossed.length > 0} label={pictureOf(id, state)} />}
      saying={sayingFor(saying, knack, state)}
      longest={LONGEST}
      isBegun={saying !== 'before'}
      main={<button type="button" className="btn btn-primary flex-1 px-1" onClick={settle}>That’ll do</button>}
    >
      <p className="text-lg text-clue">{clueFor(save, id)}</p>
      <fieldset className="lf-gaps">
        <legend className="sr-only">How much room to leave</legend>
        {FIT_STOPS.map((mm, index) => {
          const isCrossed = crossed.includes(index)
          const isLit = !isCrossed && lit.includes(index)
          return (
            <label key={mm} className="lf-choice lf-gap" data-lit={isLit || undefined} data-crossed={isCrossed || undefined}>
              <input type="radio" name="stop" className="sr-only" checked={stop === index} disabled={isCrossed} onChange={() => choose(index)} />
              <span className="text-xl leading-none">{mm === 0 ? 'None' : mm}</span>
              <span className="whitespace-nowrap text-sm leading-none">{mm === 0 ? 'at all' : 'mm'}</span>
              {isLit ? <span className="sr-only">, lit</span> : null}
              {isCrossed ? <span className="sr-only">, crossed off</span> : null}
            </label>
          )
        })}
      </fieldset>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" className="btn btn-outline min-h-11 shrink-0 px-3" disabled={noRing !== null} onClick={printRing}>Print a test ring</button>
        <RoomFor className="flex-1 basis-36 text-sm" longest={LONGEST_NOTE}><p>{ringNote(noRing, ringPlastic(save))}</p></RoomFor>
      </div>
    </BenchLayout>
  )
}
