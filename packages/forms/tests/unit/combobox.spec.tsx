import type { ComboboxOption } from '../../src/combobox'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Combobox } from '../../src/combobox'

const PLAYERS: ComboboxOption[] = ['Kevin Phillips', 'Kevin Davies', 'Kevin Nolan', 'Mesut Özil'].map((label, index) => ({ id: String(index), label }))

function Harness({ onSelect = () => {}, initial = '', placement }: { onSelect?: (option: ComboboxOption) => void, initial?: string, placement?: 'below' | 'above' }) {
  const [query, setQuery] = useState(initial)
  // The caller filters; this one keeps it simple.
  const options = PLAYERS.filter(player => player.label.toLowerCase().includes(query.toLowerCase())).slice(0, 4)
  return (
    <Combobox
      id="answer"
      label="Your answer"
      query={query}
      onQueryChange={setQuery}
      options={options}
      onSelect={(option) => {
        setQuery(option.label)
        onSelect(option)
      }}
      emptyText="No match"
      placement={placement}
    />
  )
}

const input = () => screen.getByRole('combobox', { name: 'Your answer' })
const type = (text: string) => fireEvent.change(input(), { target: { value: text } })

describe('combobox', () => {
  it('wires the combobox to its listbox', () => {
    render(<Harness />)
    const box = input()
    expect(box.getAttribute('aria-autocomplete')).toBe('list')
    expect(box.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById(box.getAttribute('aria-controls')!)?.getAttribute('role')).toBe('listbox')
  })

  it('shows nothing under the minimum length, then the options with the typed part highlighted', () => {
    render(<Harness />)
    type('ke')
    expect(input().getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryAllByRole('option')).toHaveLength(0)

    type('Kev')
    expect(input().getAttribute('aria-expanded')).toBe('true')
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(3)
    expect(options[0]?.querySelector('mark')?.textContent).toBe('Kev')
    expect(screen.getByText('3 suggestions')).toBeTruthy()
  })

  it('moves with Up and Down, picks with Enter and closes', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    type('kev')
    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    const active = input().getAttribute('aria-activedescendant')
    expect(active).toBe('answer-option-1')
    expect(document.getElementById(active!)?.getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(input(), { key: 'ArrowUp' })
    fireEvent.keyDown(input(), { key: 'ArrowUp' })
    expect(input().getAttribute('aria-activedescendant')).toBe('answer-option-2')

    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith(PLAYERS[2])
    expect((input() as HTMLInputElement).value).toBe('Kevin Nolan')
    expect(input().getAttribute('aria-expanded')).toBe('false')
  })

  it('closes with Escape and opens again with Down', () => {
    render(<Harness />)
    type('kev')
    fireEvent.keyDown(input(), { key: 'Escape' })
    expect(input().getAttribute('aria-expanded')).toBe('false')
    expect(input().getAttribute('aria-activedescendant')).toBeNull()
    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    expect(input().getAttribute('aria-expanded')).toBe('true')
    expect(input().getAttribute('aria-activedescendant')).toBe('answer-option-0')
  })

  it('picks an option by tap', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    type('mesut')
    fireEvent.click(screen.getByRole('option'))
    expect(onSelect).toHaveBeenCalledWith(PLAYERS[3])
  })

  it('announces the empty text when nothing matches', () => {
    render(<Harness />)
    type('zzzz')
    expect(input().getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByText('No match').length).toBeGreaterThan(0)
  })

  it('opens above the field, best match nearest it, with Up stepping away from the field', () => {
    render(<Harness placement="above" />)
    type('kev')
    const list = screen.getByRole('listbox')
    expect(list.className).toContain('bottom-full')
    expect(list.className).toContain('flex-col-reverse')
    fireEvent.keyDown(input(), { key: 'ArrowUp' })
    expect(input().getAttribute('aria-activedescendant')).toBe('answer-option-0')
    fireEvent.keyDown(input(), { key: 'ArrowUp' })
    expect(input().getAttribute('aria-activedescendant')).toBe('answer-option-1')
    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    expect(input().getAttribute('aria-activedescendant')).toBe('answer-option-0')
  })
})
