import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Kbd } from '@/components/Kbd'
import { useShortcut } from '@/hooks/useShortcut'
import { describeEntity } from '@/lib/entity'
import { usePeopleSearch } from './queries'

/** Every person in the data, by name or alias; every word typed must match. */
export function PeopleSearch({ selected, linkTo }: { selected?: string, linkTo: (id: string) => string }) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useShortcut('/', () => input.current?.focus())
  const found = usePeopleSearch(query)
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <label className="input input-sm w-full">
        <span className="sr-only">Find a person</span>
        <input ref={input} type="search" autoFocus placeholder="Find a person: name or alias" value={query} onChange={event => setQuery(event.target.value)} />
        <Kbd>/</Kbd>
      </label>
      {query.trim().length < 2
        ? <p className="text-sm text-base-content/60">Type at least two letters.</p>
        : found.isError
          ? <p role="alert" className="text-sm text-error">{found.error.message}</p>
          : found.data?.length === 0
            ? <p className="text-sm text-base-content/60">Nobody by that name. Add them with "Add a person".</p>
            : (
                <ul className={`flex flex-col gap-1 overflow-y-auto ${found.isPlaceholderData ? 'opacity-60' : ''}`}>
                  {(found.data ?? []).map(hit => (
                    <li key={hit.id}>
                      <Link to={linkTo(hit.id)} aria-current={hit.id === selected ? 'true' : undefined} className={`block rounded-field border px-3 py-2 ${hit.id === selected ? 'border-primary bg-base-300' : 'border-transparent hover:bg-base-300/60'}`}>
                        <div className="font-medium">{hit.name}</div>
                        <div className="truncate text-xs text-base-content/60">{describeEntity(hit)}</div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
    </div>
  )
}
