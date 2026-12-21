import type { ListFilter } from '@/features/questions/queries'
import { EmptyState } from '@ld/ui'
import { useCallback, useMemo, useRef } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { QuestionEditor } from '@/features/questions/QuestionEditor'
import { QuestionFilters } from '@/features/questions/QuestionFilters'
import { QuestionList } from '@/features/questions/QuestionList'

const KEYS = ['status', 'topic', 'difficulty', 'kind', 'template', 'flag', 'search', 'decided', 'offset'] as const

/** The queue down the left, the question open on the right. The filter lives in the address, so it survives a reload. */
export function QuestionsPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const rows = useRef<string[]>([])

  const filter = useMemo<ListFilter>(() => {
    const f: ListFilter = {}
    for (const key of KEYS) {
      const value = params.get(key)
      if (value)
        (f as Record<string, string | number>)[key] = key === 'offset' ? Number(value) : value
    }
    return f
  }, [params])
  const query = params.toString()
  const linkTo = useCallback((to: string) => `/questions/${encodeURIComponent(to)}${query ? `?${query}` : ''}`, [query])

  const setFilter = useCallback((next: ListFilter) => {
    const search = new URLSearchParams()
    for (const key of KEYS) {
      const value = next[key]
      if (value !== undefined && value !== '')
        search.set(key, String(value))
    }
    const text = search.toString()
    navigate(`${id ? `/questions/${encodeURIComponent(id)}` : '/questions'}${text ? `?${text}` : ''}`, { replace: true })
  }, [id, navigate])

  const onRows = useCallback((ids: string[]) => {
    rows.current = ids
  }, [])
  const open = useCallback((to: string) => navigate(linkTo(to)), [navigate, linkTo])
  // After a decision, the next question in the queue opens. A decided question may leave the queue, so the next is
  // found from the order as it was.
  const next = useCallback(() => {
    const at = rows.current.indexOf(id ?? '')
    const after = rows.current[at + 1]
    if (at !== -1 && after)
      open(after)
  }, [id, open])

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)] 2xl:grid-cols-[28rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-16 lg:h-[calc(100dvh-5.5rem)] lg:overflow-hidden">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Questions</h1>
          <Link to="/questions/new" className="btn btn-primary btn-sm">Write one</Link>
        </div>
        <QuestionFilters value={filter} onChange={setFilter} />
        <div className="max-h-96 min-h-0 flex-1 overflow-y-auto lg:-mr-2 lg:max-h-none lg:pr-2">
          <QuestionList filter={filter} selected={id} linkTo={linkTo} onOffset={offset => setFilter({ ...filter, offset })} onRows={onRows} onOpen={open} />
        </div>
      </aside>
      <section aria-label="The question" className="min-w-0">
        {id
          ? <QuestionEditor key={id} id={id} onDecided={next} />
          : <EmptyState title="Pick a question" body="Choose one from the list, or press J to open the first. A approves, R rejects, E rewords, / searches." />}
      </section>
    </div>
  )
}
