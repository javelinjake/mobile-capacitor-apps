import type { SkillPageProps } from '../skill-page'
import type { Stroke } from './plan'
import type { Saying } from './words'
import { isYours, litSquares, shapeSkill } from '@ld/little-fixing-core'
import { useMemo, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { ShapePicture } from './ShapePicture'
import { useHoldUp } from './use-hold-up'
import { longestFor, sayingFor, titleFor } from './words'

/**
 * No hole to measure, so you draw it: ten squares by ten, a block at a time, from the half that is left, an old photograph
 * or a sketch with a number gone. You can hold it up as often as you like, and it says how many squares are wrong.
 */
export function ShapePage({ bench }: SkillPageProps) {
  const { start, knack, isCalm } = bench
  const { id } = start.part
  const [state, setState] = useState(() => shapeSkill.begin(start))
  const [saying, setSaying] = useState<Saying>('before')
  const [stroke, setStroke] = useState<Stroke | null>(null)
  const { held, holdUp } = useHoldUp(isCalm)
  const lit = useMemo(() => litSquares(state, knack).filter(square => isYours(state, square)), [state, knack])
  const isEmpty = state.rows === shapeSkill.move(state, { do: 'start-again' }).rows

  function goOn(next: Stroke | null) {
    if (next && !stroke)
      haptics.tick('light')
    setStroke(next)
  }

  function draw({ from, to, isThere }: Stroke) {
    sound.play(isThere ? 'pencil' : 'rubber')
    setState(before => shapeSkill.move(before, { do: 'draw', from, to, isThere }))
    setSaying('drawing')
  }

  function holdItUp() {
    const next = shapeSkill.move(state, { do: 'hold-up' })
    sound.play(next.wrong === 0 ? 'layer-down' : 'catch')
    setState(next)
    setSaying('held-up')
    holdUp()
  }

  function startAgain() {
    sound.play('rubber')
    setState(before => shapeSkill.move(before, { do: 'start-again' }))
    setSaying('drawing')
  }

  function settle() {
    const result = shapeSkill.result(shapeSkill.move(state, { do: 'settle' }))
    if (result)
      bench.finish(result)
  }

  return (
    <BenchLayout
      bench={bench}
      title={titleFor(id)}
      picture={<ShapePicture state={state} lit={lit} held={held} stroke={stroke} onStroke={goOn} onDraw={draw} />}
      saying={sayingFor(saying, knack, state, stroke)}
      longest={longestFor(state)}
      isBegun={saying !== 'before' || stroke !== null}
      main={<button type="button" className="btn btn-primary flex-1 px-1" disabled={isEmpty} onClick={settle}>That’ll do</button>}
    >
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" disabled={isEmpty} onClick={holdItUp}>Hold it up</button>
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" disabled={isEmpty} onClick={startAgain}>Start again</button>
      </div>
    </BenchLayout>
  )
}
