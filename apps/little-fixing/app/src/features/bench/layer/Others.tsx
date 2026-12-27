import type { Bench } from '../skill-page'

/** The two ways out of having to be steady: the other way of doing it, and not doing it at all. Always there. */
export function Others({ bench, other, onOther, isOver }: { bench: Bench, other: string, onOther: () => void, isOver: boolean }) {
  return (
    <div className={`lf-others flex flex-wrap gap-1.5 ${isOver ? 'invisible' : ''}`}>
      <button type="button" className="btn btn-outline min-h-11 flex-1 whitespace-nowrap px-1 text-base" onClick={onOther}>{other}</button>
      <button type="button" className="btn btn-outline min-h-11 flex-1 whitespace-nowrap px-1 text-base" onClick={() => bench.finish('fine')}>Just print it</button>
    </div>
  )
}
