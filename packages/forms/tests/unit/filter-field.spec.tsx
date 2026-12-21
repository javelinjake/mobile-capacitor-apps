import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { FilterField } from '../../src/filter-field'

const LIFTS = ['Bench press', 'Overhead press', 'Push-ups']

function Harness({ onSubmit }: { onSubmit: (first: string | undefined) => void }) {
  const [query, setQuery] = useState('')
  const matches = LIFTS.filter(lift => lift.toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <FilterField id="search" label="Search lifts" query={query} onQueryChange={setQuery} onSubmit={() => onSubmit(matches[0])} status={`${matches.length} found`} />
      <ul>{matches.map(lift => <li key={lift}>{lift}</li>)}</ul>
    </>
  )
}

const field = () => screen.getByRole('searchbox', { name: 'Search lifts' })

describe('filter field', () => {
  it('filters the page without a popup and announces the count it describes', () => {
    render(<Harness onSubmit={() => {}} />)
    fireEvent.change(field(), { target: { value: 'press' } })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    const status = document.getElementById(field().getAttribute('aria-describedby')!)
    expect(status?.textContent).toBe('2 found')
    expect(status?.getAttribute('aria-live')).toBe('polite')
  })

  it('submits the first match on Enter and clears on Escape', () => {
    const onSubmit = vi.fn()
    render(<Harness onSubmit={onSubmit} />)
    fireEvent.change(field(), { target: { value: 'ups' } })
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledWith('Push-ups')
    fireEvent.keyDown(field(), { key: 'Escape' })
    expect((field() as HTMLInputElement).value).toBe('')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })
})
