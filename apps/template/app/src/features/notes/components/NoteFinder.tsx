import type { Note } from '@/features/notes/types/note'
import { Combobox, foldText } from '@ld/forms'
import { useState } from 'react'
import { useNavigate } from 'react-router'

/**
 * Find a note by title. The pattern for any field with suggestions: docked at the bottom of the screen, just above
 * the keyboard, with the suggestions opening upwards so the keyboard never hides them (docs/mobile-ux.md).
 */
export function NoteFinder({ notes }: { notes: Note[] }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const wanted = foldText(query.trim())
  const options = wanted
    ? notes.filter(note => foldText(note.title).includes(wanted)).slice(0, 6).map(note => ({ id: note.id, label: note.title }))
    : []
  return (
    <Combobox
      id="find-note"
      label="Find a note"
      query={query}
      onQueryChange={setQuery}
      options={options}
      onSelect={(option) => {
        setQuery('')
        navigate(`/notes/${option.id}`)
      }}
      minChars={1}
      placeholder="Type a title"
      emptyText="No note with that title"
      placement="above"
      className="min-w-0 flex-1"
    />
  )
}
