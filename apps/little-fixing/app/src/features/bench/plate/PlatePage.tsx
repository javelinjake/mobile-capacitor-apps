import type { PlateMove } from '@ld/little-fixing-core'
import type { SkillPageProps } from '../skill-page'
import { howItFilled, isAllOn, jobMinutes, laidOf, minutesStanding, plateSkill, tallest, told, village } from '@ld/little-fixing-core'
import { useEffect, useMemo, useState } from 'react'
import { hoursInShort } from '@/components/plate/names'
import { PlateBoard } from '@/components/plate/PlateBoard'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { LONGEST, longFor, sayingFor, titleFor } from './words'

/** What the picture is painted in before you have chosen. It is asked for after this. */
const ANY = 'PLA'

/**
 * A repair that comes in several pieces, and the plate they all go on. It is the same plate that boxes are laid out on, with
 * one of them and nothing else to add, and it is never short of room for anybody who turns things over.
 */
export function PlatePage({ bench }: SkillPageProps) {
  const { start, knack, isCalm, finishPlate } = bench
  const { part } = start
  const [state, setState] = useState(() => plateSkill.begin(start))
  const [hasPopped, setPopped] = useState(false)
  const isNeat = isAllOn(state) && howItFilled(state) === 'neat'

  function move(next: PlateMove) {
    const after = plateSkill.move(state, next)
    setPopped(next.do === 'turn' && state.pieces[next.piece]!.at !== null && after.pieces[next.piece]!.at === null)
    setState(after)
  }
  useEffect(() => {
    if (!isNeat)
      return
    sound.play('neat')
    haptics.buzz('success')
  }, [isNeat])

  const things = useMemo(() => state.pieces.map(({ block, now, at }, id) => ({ id, name: `Piece ${id + 1}`, item: part.id, block, now, at })), [state.pieces, part.id])
  // What it takes with all of them lying down, on the printer you are at.
  const printer = start.save.printers.find(({ id }) => id === start.printer)
  const flat = printer ? jobMinutes(village, { ...start.save, settled: {} }, printer, part.id) : part.minutes
  const minutesFor = (tall: number) => minutesStanding(flat, part, tall)
  const isOn = laidOf(state).length > 0

  return (
    <BenchLayout
      bench={bench}
      title={titleFor(part.id)}
      picture={(
        <PlateBoard
          size={state.size}
          plastic={bench.plastic ?? ANY}
          things={things}
          takes={tall => ({ inShort: hoursInShort(minutesFor(tall)), aloud: tall === 0 ? 'Nothing on the plate.' : `It takes ${told.howLong(minutesFor(tall))}.` })}
          isNeat={isNeat}
          isCalm={isCalm}
          onPut={(piece, { x, y }) => move({ do: 'put', piece, x, y })}
          onTurn={piece => move({ do: 'turn', piece })}
          onLift={piece => move({ do: 'lift', piece })}
        />
      )}
      saying={sayingFor(state, knack, hasPopped)}
      longest={LONGEST}
      isBegun={isOn}
      main={(
        <button type="button" className="btn btn-primary flex-1 px-1" disabled={!isAllOn(state)} onClick={() => finishPlate(plateSkill.move(state, { do: 'settle' }))}>
          {isAllOn(state) ? 'That’ll do' : 'All of them, first'}
        </button>
      )}
    >
      <div className="lf-plate-row">
        <p className="text-lg leading-tight text-primary" data-testid="takes">{longFor(minutesFor(tallest(laidOf(state))), state)}</p>
        {isAllOn(state)
          ? <button type="button" className="btn btn-outline min-h-12 px-1 text-base" onClick={() => setState(plateSkill.begin(start))}>Start again</button>
          : <button type="button" className="btn btn-outline min-h-12 px-1 text-base" onClick={() => move({ do: 'fill' })}>Fill it for me</button>}
      </div>
    </BenchLayout>
  )
}
