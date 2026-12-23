import type { Programme } from '@/lib/workout/programme'
import { roundsDone } from '@/lib/workout/programme'

/** Today, once every round of the plan is done. The button below it opens the round-up. */
export function FinishedCard({ programme }: { programme: Programme }) {
  return (
    <section className="drawing-frame mb-5 border border-base-300 bg-base-100" aria-labelledby="finished-heading">
      <div className="title-strip measure">
        <h2 id="finished-heading">Programme finished</h2>
        <span>{`${roundsDone(programme)} rounds`}</span>
      </div>
      <div className="p-4">
        <h3 className="text-2xl font-bold">{programme.name}</h3>
        <p className="mt-1 text-sm">Every round is done. See what it came to and choose what is next.</p>
      </div>
    </section>
  )
}
