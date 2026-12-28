import type { Cog, Peg } from '@ld/little-fixing-core'
import type { SkillPageProps } from '../skill-page'
import type { InHand } from './GearsPicture'
import type { Did } from './words'
import { gearsSkill, inTheWay, isWorkedOut, SHOWN_ONE } from '@ld/little-fixing-core'
import { useEffect, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { GearsPicture } from './GearsPicture'
import { longestFor, placesFor, sayingFor, TITLE } from './words'

/**
 * Things that move. One gear turns and one ought to, and you put gears on the pegs between them until it does. You can turn
 * it as often as you like, and it shows you which one is stuck, or that the last one goes round backwards.
 */
export function GearsPage({ bench }: SkillPageProps) {
  const { start, knack, isCalm, puzzle } = bench
  const [state, setState] = useState(() => puzzle?.gears ?? gearsSkill.begin(start))
  const [held, setHeld] = useState<InHand | null>(null)
  const [last, setLast] = useState<Did>({ did: 'nothing' })
  const canGo = puzzle ? state.on.length > 0 : state.turned !== null && state.turned.goes !== 'still'
  useEffect(() => puzzle?.keep(state), [puzzle, state])

  function hold(next: InHand | null) {
    if (next)
      haptics.tick('light')
    sound.play(next ? 'gear-up' : 'gear-down')
    setHeld(next)
    setLast({ did: next ? 'pick-up' : 'put-back' })
  }

  function take(gear: Cog, next: InHand) {
    hold(next)
    setState(before => gearsSkill.move(before, { do: 'take', peg: gear }))
  }

  function put(peg: Peg, { size }: InHand) {
    const gear = { across: peg.across, down: peg.down, size }
    const other = inTheWay(state, gear)
    setHeld(null)
    if (other) {
      sound.play('gear-clash')
      setLast({ did: 'too-close', other })
      return
    }
    haptics.tick('light')
    sound.play('gear-on')
    setState(before => gearsSkill.move(before, { do: 'put', peg, size }))
    setLast({ did: 'put', gear })
  }

  function turn() {
    const next = gearsSkill.move(state, { do: 'turn' })
    sound.play(next.turned?.stuck ? 'gears-stick' : 'gear-tock')
    // As often as you like, so it goes round again from the start.
    setState(next.turned ? { ...next, turned: { ...next.turned } } : next)
    setHeld(null)
    setLast({ did: 'turn' })
  }

  function ask() {
    const next = gearsSkill.move(state, { do: 'show' })
    if (next !== state)
      sound.play('gear-on')
    setState(next)
    setHeld(null)
    setLast({ did: 'ask' })
  }

  function settle() {
    // Only the best answer will do for the puzzle of the day, so with anything else you see what it does.
    if (puzzle)
      return isWorkedOut(state) ? puzzle.handIn(state) : turn()
    const result = gearsSkill.result(gearsSkill.move(state, { do: 'settle' }))
    if (result)
      bench.finish(result)
  }

  return (
    <BenchLayout
      bench={bench}
      title={puzzle?.title ?? TITLE}
      picture={(
        <GearsPicture
          state={state}
          knack={knack}
          held={held}
          isCalm={isCalm}
          places={placesFor(state, last)}
          bumped={last.did === 'too-close' ? last.other : null}
          onHold={hold}
          onTake={take}
          onPut={put}
          onBarePeg={() => setLast({ did: 'press-a-bare-peg' })}
        />
      )}
      saying={sayingFor(state, knack, last, puzzle ? SHOWN_ONE : undefined)}
      longest={longestFor(state)}
      isBegun={last.did !== 'nothing'}
      main={<button type="button" className="btn btn-primary flex-1 px-1" disabled={!canGo} onClick={settle}>That’ll do</button>}
    >
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" onClick={turn}>Turn it</button>
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" onClick={ask}>Show me one</button>
      </div>
    </BenchLayout>
  )
}
