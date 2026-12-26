import type { SkillPageProps } from '../skill-page'
import { cornersSkill, LAST_TURN, paperAt } from '@ld/little-fixing-core'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { BenchLayout } from '../BenchLayout'
import { CornersPicture } from './CornersPicture'
import { Others } from './Others'
import { CORNER_NAMES, cornersSaying, LONGEST_CORNERS, PAPER, TITLE } from './words'

/** The first layer with nothing to be quick about: a slip of paper under each corner, and a knob to turn until it drags. */
export function CornersPage({ bench, onOther }: SkillPageProps & { onOther: () => void }) {
  const { start } = bench
  const [state, setState] = useState(() => cornersSkill.begin(start))
  const [last, setLast] = useState<number | null>(null)
  const { corners, isShown } = state

  function turn(corner: number, to: number) {
    const after = cornersSkill.move(state, { do: 'turn', corner, to })
    if (after === state)
      return
    haptics.tick('light')
    sound.play(paperAt((after as typeof state).corners[corner]!) === 'drags' ? 'paper' : 'knob')
    setState(after)
    setLast(corner)
  }

  function settle() {
    const result = cornersSkill.result(cornersSkill.move(state, { do: 'settle' }))
    if (result)
      bench.finish(result)
  }

  return (
    <BenchLayout
      bench={bench}
      title={TITLE}
      picture={<CornersPicture part={start.part.id} corners={corners} last={last} />}
      saying={cornersSaying(corners, last, isShown)}
      longest={LONGEST_CORNERS}
      isBegun={last !== null}
      main={<button type="button" className="btn btn-primary flex-1 px-1" onClick={settle}>Print it</button>}
    >
      <div className="lf-corners">
        {corners.map((corner, index) => {
          const { at, right } = corner
          const name = CORNER_NAMES[index]!
          const paper = paperAt(corner)
          return (
            <div key={name} role="group" aria-label={name} className="lf-corner" data-paper={paper}>
              <span className="lf-corner-name">{name}</span>
              <span className="lf-corner-paper">{PAPER[paper]}</span>
              <Turn label={`Turn ${name.toLowerCase()} down`} sign="−" isLit={isShown && at > right} isAtEnd={at === 0} onPress={() => turn(index, at - 1)} />
              <span className="lf-pips" aria-hidden="true">
                {Array.from({ length: LAST_TURN + 1 }, (_, stop) => <i key={stop} data-on={stop === at || undefined} />)}
              </span>
              <Turn label={`Turn ${name.toLowerCase()} up`} sign="+" isLit={isShown && at < right} isAtEnd={at === LAST_TURN} onPress={() => turn(index, at + 1)} />
            </div>
          )
        })}
      </div>
      <Others bench={bench} other="A line instead" onOther={onOther} isOver={false} />
    </BenchLayout>
  )
}

function Turn({ label, sign, isLit, isAtEnd, onPress }: { label: string, sign: string, isLit: boolean, isAtEnd: boolean, onPress: () => void }) {
  return (
    <button type="button" aria-label={isLit ? `${label}, lit` : label} aria-disabled={isAtEnd} data-lit={isLit || undefined} data-haptics="none" className="lf-turn" onClick={onPress}>
      {sign}
    </button>
  )
}
