import type { EntityHit } from '@/lib/api'
import { Combobox } from '@ld/forms'
import { useState } from 'react'
import { useEntitySearch } from '@/hooks/useEntitySearch'
import { describeEntity } from '@/lib/entity'

const NONE: string[] = []

/**
 * Type a name, pick someone. Matches names and aliases; every word typed must match. Each suggestion shows birth
 * year, fame and clubs so two people with one name can be told apart.
 */
export function EntityPicker({ id, label, kind, onPick, exclude = NONE, autoFocus = false, placeholder = 'Type a name' }: {
  id: string
  label: string
  kind?: string
  onPick: (hit: EntityHit) => void
  /** Ids not to offer, such as answers already there. */
  exclude?: string[]
  autoFocus?: boolean
  placeholder?: string
}) {
  const [query, setQuery] = useState('')
  const found = useEntitySearch(query, { kind })
  const hits = (found.data ?? []).filter(h => !exclude.includes(h.id))
  const already = (found.data ?? []).filter(h => exclude.includes(h.id)).map(h => h.name)
  const empty = found.isFetching
    ? 'Searching...'
    : already.length > 0
      ? `Already here: ${already.join(', ')}.`
      : 'Nobody by that name. Check the spelling, or add them on the People screen.'
  return (
    <Combobox
      id={id}
      label={label}
      query={query}
      onQueryChange={setQuery}
      minChars={2}
      autoFocus={autoFocus}
      placeholder={placeholder}
      emptyText={empty}
      options={hits.map(h => ({ id: h.id, label: h.name, hint: describeEntity(h) }))}
      onSelect={(option) => {
        const hit = hits.find(h => h.id === option.id)
        if (hit) {
          onPick(hit)
          setQuery('')
        }
      }}
    />
  )
}
