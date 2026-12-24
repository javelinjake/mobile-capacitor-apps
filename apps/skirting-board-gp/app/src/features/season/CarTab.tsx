import type { BodyId, EconomyState, LookGoal, NextLook } from '@ld/skirting-board-gp-core'
import { garageOf, lookOf, lookProgress } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { BODY_LABEL, PAINT_LABEL } from '@/lib/career/words'
import { game } from '@/lib/game/game'
import { bodySide, PALETTE } from '@/lib/race'
import { ROSTER } from '@/lib/roster'

const GOAL: Record<LookGoal, [one: string, many: string]> = { rooms: ['room won', 'rooms won'], golds: ['gold', 'golds'], houses: ['house won on tour', 'houses won on tour'] }

/** What the next look is, what it takes, and how far off it is. */
function nextWords(label: string, { by, count }: Pick<NextLook<string>, 'by' | 'count'>, progress: Record<LookGoal, number>): string {
  return `Next: ${label}, with ${formatNumber(count)} ${GOAL[by][count === 1 ? 0 : 1]}. You have ${formatNumber(progress[by])}.`
}

/** The player's own car, number 04: paint for rooms and houses won, body shapes for golds and houses. Looks only. */
export function CarTab({ economy }: { economy: EconomyState }) {
  const { paints, bodies, nextPaint, nextBody } = garageOf(economy)
  const look = lookOf(economy)
  const progress = lookProgress(economy)
  return (
    <>
      <div className="flex flex-col items-center border-2 border-construction py-3">
        <BodyDrawing body={look.body} colour={PALETTE.paints[look.paint]} className="h-28" />
        <p className="px-3 text-center text-base">{`Number ${ROSTER[0]}, your own car. How it looks never changes how fast it goes.`}</p>
      </div>
      <section aria-label="Paint">
        <h3 className="text-lg font-bold">Paint</h3>
        <div className="mt-1 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Paint">
          {paints.map(paint => (
            <button
              key={paint}
              type="button"
              role="radio"
              aria-checked={paint === look.paint}
              aria-label={PAINT_LABEL[paint]}
              className={`h-12 border-2 p-1 ${paint === look.paint ? 'border-primary' : 'border-construction'}`}
              onClick={() => game.setLook({ paint })}
            >
              <span className="block size-full" style={{ backgroundColor: PALETTE.paints[paint] }} />
            </button>
          ))}
        </div>
        {nextPaint
          ? <p className="mt-1 text-sm text-base-content/80">{nextWords(PAINT_LABEL[nextPaint.id], nextPaint, progress)}</p>
          : <p className="mt-1 text-sm text-base-content/80">Every paint is yours.</p>}
      </section>
      <section aria-label="Body">
        <h3 className="text-lg font-bold">Body</h3>
        <div className="mt-1 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Body">
          {bodies.map(body => (
            <button
              key={body}
              type="button"
              role="radio"
              aria-checked={body === look.body}
              data-testid={`body-${body}`}
              className={`flex flex-col items-center border-2 px-2 pb-2 ${body === look.body ? 'border-primary bg-base-300' : 'border-construction'}`}
              onClick={() => game.setLook({ body })}
            >
              <BodyDrawing body={body} colour={PALETTE.paints[look.paint]} className="h-14" />
              <span className="text-base font-bold leading-none">{BODY_LABEL[body]}</span>
            </button>
          ))}
        </div>
        {nextBody
          ? <p className="mt-1 text-sm text-base-content/80">{nextWords(BODY_LABEL[nextBody.id], nextBody, progress)}</p>
          : <p className="mt-1 text-sm text-base-content/80">Every body is yours.</p>}
      </section>
    </>
  )
}

/** The car from the side, drawn from the same numbers as the one on the track. */
function BodyDrawing({ body, colour, className }: { body: BodyId, colour: string, className: string }) {
  const { hull, cabin, extras } = bodySide(body)
  return (
    <svg viewBox="0 0 100 45" className={className} aria-hidden="true">
      <g fill={colour} className="stroke-base-100" strokeWidth="0.8">
        {[...new Set(extras)].map(points => <polygon key={points} points={points} />)}
        <polygon points={hull} />
      </g>
      {cabin ? <polygon points={cabin} className="fill-asphalt stroke-keyline" strokeWidth="0.8" /> : null}
      {[20, 80].map(x => <circle key={x} cx={x} cy="35" r="7" className="fill-asphalt stroke-keyline" strokeWidth="1.2" />)}
    </svg>
  )
}
