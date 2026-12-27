import type { ShapeState } from '@ld/little-fixing-core'
import type { SkillPageProps } from '../skill-page'
import type { Stroke } from './plan'
import type { Saying } from './words'
import { isWorkedOut, litSquares, shapeSkill, wrongAloud } from '@ld/little-fixing-core'
import { useEffect, useMemo, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { ShapePicture } from './ShapePicture'
import { putAside, throwAway, unfinished } from './unfinished'
import { useHoldUp } from './use-hold-up'
import { longestFor, sayingFor, titleFor } from './words'

/**
 * No hole to measure, so you draw it: ten squares by ten, a block at a time, from the half that is left, an old photograph
 * or a sketch with a number gone. You can hold it up as often as you like, and it says how many squares are wrong.
 */
export function ShapePage({ bench }: SkillPageProps) {
  const { start, knack, isCalm, play, puzzle } = bench
  const { id } = start.part
  const [state, setState] = useState(() => {
    if (puzzle?.drawing)
      return puzzle.drawing
    const first = shapeSkill.begin(start)
    return unfinished(play, first) ?? first
  })
  const isEmpty = state.rows === shapeSkill.move(state, { do: 'start-again' }).rows
  const [saying, setSaying] = useState<Saying>(isEmpty ? 'before' : 'drawing')
  const [stroke, setStroke] = useState<Stroke | null>(null)
  /** What you had when you pressed "Start again", until you draw something else. It is right beside "Hold it up". */
  const [rubbedOut, setRubbedOut] = useState<ShapeState | null>(null)
  const { held, holdUp } = useHoldUp(isCalm)
  const lit = useMemo(() => litSquares(state, knack), [state, knack])
  useEffect(() => puzzle ? puzzle.keep(state) : putAside(play, state, isEmpty), [puzzle, play, state, isEmpty])

  function goOn(next: Stroke | null) {
    if (next && !stroke)
      haptics.tick('light')
    setStroke(next)
  }

  function draw({ from, to, isThere }: Stroke) {
    sound.play(isThere ? 'pencil' : 'rubber')
    setState(before => shapeSkill.move(before, { do: 'draw', from, to, isThere }))
    setRubbedOut(null)
    setSaying('drawing')
  }

  function holdItUp() {
    const next = shapeSkill.move(state, { do: 'hold-up' })
    sound.play(next.wrong === 0 ? 'layer-down' : 'catch')
    setState(next)
    // A corner you had pressed is let go of. What it says now is how this went, and not how big that was.
    setStroke(null)
    setSaying('held-up')
    holdUp()
  }

  function startAgain() {
    sound.play('rubber')
    setState(shapeSkill.move(state, { do: 'start-again' }))
    setRubbedOut(state)
    setStroke(null)
    setSaying('before')
  }

  function putItBack(before: ShapeState) {
    sound.play('pencil')
    setState(before)
    setRubbedOut(null)
    setStroke(null)
    setSaying('drawing')
  }

  function settle() {
    // Only the best answer will do for the puzzle of the day, so anything else is held up for you to see how far off it is.
    if (puzzle)
      return isWorkedOut(state) ? puzzle.handIn(state) : holdItUp()
    const result = shapeSkill.result(shapeSkill.move(state, { do: 'settle' }))
    if (!result)
      return
    throwAway(play, state)
    bench.finish(result)
  }

  return (
    <BenchLayout
      bench={bench}
      title={puzzle?.title ?? titleFor(id)}
      picture={<ShapePicture state={state} lit={lit} held={held} stroke={stroke} onStroke={goOn} onDraw={draw} />}
      saying={puzzle && saying === 'held-up' && !stroke ? wrongAloud({ wrong: state.wrong ?? 0 }) : sayingFor(saying, knack, state, stroke)}
      longest={longestFor(state)}
      isBegun={saying !== 'before' || stroke !== null}
      main={<button type="button" className="btn btn-primary flex-1 px-1" disabled={isEmpty} onClick={settle}>That’ll do</button>}
    >
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" disabled={isEmpty} onClick={holdItUp}>Hold it up</button>
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" disabled={isEmpty && !rubbedOut} onClick={() => rubbedOut ? putItBack(rubbedOut) : startAgain()}>{rubbedOut ? 'Put it back' : 'Start again'}</button>
      </div>
    </BenchLayout>
  )
}
