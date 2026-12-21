import type { ReplayScene } from './from-report'
import { authoredLook } from './players'
import { SEQUENCE_FAMILIES, sequenceFor } from './sequences'

const VARIATIONS = ['A', 'B', 'C'] as const

// The replay lab's list of authored sequences: each family's three, unshaped, for checking how they move.
export function SequenceList({ current, onScene }: { current: ReplayScene | null, onScene: (scene: ReplayScene) => void }) {
  return (
    <details className="pp-inspector">
      <summary>{`Authored sequences: ${SEQUENCE_FAMILIES.length * VARIATIONS.length}`}</summary>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Select an authored sequence">
        {SEQUENCE_FAMILIES.flatMap(family => VARIATIONS.map((variation) => {
          const move = sequenceFor(family, variation)!
          const name = `${family} ${variation}`
          return (
            <button
              key={name}
              type="button"
              className="btn"
              aria-pressed={current?.move.label === move.label && current.move.player === name}
              onClick={() => onScene({ move: { ...move, minute: 30, player: name, commentary: [name, move.label, move.label, move.label] }, look: authoredLook, lines: [move.label] })}
            >
              {name}
            </button>
          )
        }))}
      </div>
    </details>
  )
}
