import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CompareGrid } from '../../src/compare-grid'
import { CopyField } from '../../src/copy-field'
import { RankList, RankRow } from '../../src/rank'

describe('compareGrid', () => {
  it('is a table with column and row headers, locked cells and selectable cells', () => {
    const onSelect = vi.fn()
    render(
      <CompareGrid
        caption="Answers"
        columns={[{ id: 'you', label: 'You' }, { id: 'rich', label: 'Rich' }]}
        rows={[{ id: 'q1', label: 'Q1', cells: { you: { title: 'Kane', value: '£40M', onSelect, selectLabel: 'Your answer' }, rich: { title: '', locked: true } } }]}
        totals={{ label: 'Total', cells: { you: '£40M' } }}
        lockedLabel="Hidden"
      />,
    )
    expect(screen.getByRole('table', { name: 'Answers' })).toBeTruthy()
    expect(screen.getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['You', 'Rich'])
    expect(screen.getAllByRole('rowheader').map(cell => cell.textContent)).toEqual(['Q1', 'Total'])
    expect(screen.getByText('Hidden')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Your answer' }))
    expect(onSelect).toHaveBeenCalledOnce()
  })
})

describe('compareGrid stagger', () => {
  it('caps the rise delay, so the last cell of a big grid does not wait seconds', () => {
    const columns = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, label: `P${i}` }))
    const rows = Array.from({ length: 10 }, (_, r) => ({
      id: `q${r}`,
      label: `Q${r}`,
      cells: Object.fromEntries(columns.map(column => [column.id, { title: `${column.label}-${r}` }])),
    }))
    render(<CompareGrid caption="Answers" columns={columns} rows={rows} />)
    const delays = screen.getAllByText(/^P\d+-\d+$/).map(cell => cell.closest<HTMLElement>('.ld-rise')?.style.getPropertyValue('--ld-delay') ?? '')
    expect(delays[1]).toBe('40ms')
    expect(delays.at(-1)).toBe('480ms')
    expect(Math.max(...delays.map(delay => Number.parseInt(delay || '0', 10)))).toBe(480)
  })
})

describe('compareGrid sizes', () => {
  it('pins a badge over the cell, marks a cell and pins a column', () => {
    render(
      <CompareGrid
        caption="Answers"
        columns={[{ id: 'you', label: 'You' }, { id: 'rich', label: 'Rich' }]}
        rows={[{ id: 'q1', label: 'Q1', cells: { you: { title: 'Kane', value: '£40M', badge: '🔥2', marked: true }, rich: { title: 'Saka', value: '£12M' } } }]}
        pinnedColumn="you"
      />,
    )
    const badge = screen.getByText('🔥2')
    expect(badge.className).toContain('absolute')
    expect(badge.closest('div')?.className).toContain('inset_0_0_0_2px')
    const [you, rich] = screen.getAllByRole('columnheader')
    expect(you?.className).toContain('sticky')
    expect(rich?.className).not.toContain('sticky')
    // Every column the same fixed width, whatever its cells hold.
    expect(you?.className).toContain('w-[5.75rem]')
    expect(rich?.className).toContain('w-[5.75rem]')
  })
})

describe('compareGrid row header', () => {
  it('heads the row labels, and sticks where the columns already sit', () => {
    render(
      <CompareGrid
        caption="Answers"
        rowHeader="Qs"
        columns={[{ id: 'you', label: 'You' }, { id: 'rich', label: 'Rich' }]}
        rows={[{ id: 'q1', label: 'Q1', cells: { you: { title: 'Kane' }, rich: { title: 'Saka' } } }]}
        pinnedColumn="you"
      />,
    )
    const [corner, you] = screen.getAllByRole('columnheader')
    expect(corner?.textContent).toBe('Qs')
    // 4px of table spacing, then the 44px label column and 4px more: no slide before they stick.
    expect(corner?.className).toContain('left-1')
    expect(you?.className).toContain('left-[3.25rem]')
  })
})

describe('rankList', () => {
  it('is a named ordered list; an unranked row shows a dash', () => {
    render(
      <RankList label="Today">
        <RankRow rank={1} title="Rich" emphasis="leader" value="£93M" />
        <RankRow rank={null} title="Adam" emphasis="pending" action={<button type="button">Nudge</button>} />
      </RankList>,
    )
    const list = screen.getByRole('list', { name: 'Today' })
    expect(list.tagName).toBe('OL')
    const rows = screen.getAllByRole('listitem')
    expect(rows[0]?.getAttribute('data-emphasis')).toBe('leader')
    expect(rows[1]?.textContent).toContain('–')
    expect(screen.getByRole('button', { name: 'Nudge' })).toBeTruthy()
  })
})

describe('copyField', () => {
  it('copies the value and says so', async () => {
    const copy = vi.fn(async () => {})
    const onCopied = vi.fn()
    render(<CopyField label="Invite link" value="https://example.test/j/1" copy={copy} onCopied={onCopied} onShare={() => {}} />)
    expect((screen.getByLabelText('Invite link') as HTMLInputElement).value).toBe('https://example.test/j/1')
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
    expect(copy).toHaveBeenCalledWith('https://example.test/j/1')
    expect(onCopied).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy()
  })
})
