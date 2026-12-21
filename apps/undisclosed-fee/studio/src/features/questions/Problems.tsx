import type { QuestionView } from '@/lib/api'
import { words } from '@/lib/format'
import { useFacets } from './queries'

const BLOCKING = new Set(['too-few-answers', 'unknown-entity', 'no-obvious-answers', 'no-marquee', 'no-long-tail'])

/** What the rules say about the question as it stands, worded for a person, live as answers change. */
export function Problems({ view }: { view: QuestionView }) {
  const facets = useFacets()
  const explain = facets.data?.explain ?? {}
  const flags = [...new Set([...view.problems, ...view.question.flags.filter(f => /^(?:rejected|possibly-missing):/.test(f))])]
  const blocking = flags.filter(f => BLOCKING.has(f))
  const other = flags.filter(f => !BLOCKING.has(f))
  return (
    <section aria-label="Rules" className="flex flex-col gap-2">
      {blocking.length === 0
        ? <div className="rounded-box border border-success/40 px-3 py-2 text-sm text-success">Meets every rule for a good question.</div>
        : (
            <div className="rounded-box border border-error/50 bg-error/10 px-3 py-2 text-sm">
              <div className="font-semibold text-error">Breaks the rules for a good question</div>
              <ul className="mt-1 list-disc pl-5">
                {blocking.map(f => <li key={f}>{explain[f] ?? words(f)}</li>)}
              </ul>
            </div>
          )}
      {other.length > 0 || view.alwaysReview
        ? (
            <div className="rounded-box border border-warning/40 px-3 py-2 text-sm">
              <div className="font-semibold text-warning">Worth a look</div>
              <ul className="mt-1 list-disc pl-5">
                {view.alwaysReview ? <li>{view.alwaysReview}</li> : null}
                {other.map((f) => {
                  const [code, detail] = [f.split(':')[0]!, f.split(':').slice(1).join(':')]
                  return (
                    <li key={f}>
                      {explain[code] ?? words(code)}
                      {detail ? <span className="text-base-content/70">{` "${detail}"`}</span> : null}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        : null}
    </section>
  )
}
