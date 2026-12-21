import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BoxButton, ChoiceRow, LetterTiles, Tag, TimerStrip, Token } from '../../src/boxed'

describe('boxButton', () => {
  it('presses, and a disabled one stays findable but does nothing', () => {
    const onClick = vi.fn()
    const { rerender } = render(<BoxButton tone="ink" size="lg" onClick={onClick}>Start game</BoxButton>)
    const button = screen.getByRole('button', { name: 'Start game' })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    expect(button.className).toContain('ld-box-shadow')

    rerender(<BoxButton tone="ink" size="lg" disabled onClick={onClick}>Start game</BoxButton>)
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.hasAttribute('disabled')).toBe(false)
    expect(button.className).toContain('ld-box-dashed')
    expect(button.className).not.toContain('ld-box-shadow')
  })

  it('shows the busy label and ignores presses while busy', () => {
    const onClick = vi.fn()
    render(<BoxButton tone="accent" busy busyLabel="Joining" onClick={onClick}>Join the room</BoxButton>)
    fireEvent.click(screen.getByRole('button', { name: 'Joining' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('choiceRow', () => {
  it('is a real radio named by its row, with the shadow on the chosen one', () => {
    const onChange = vi.fn()
    render(
      <>
        <ChoiceRow type="radio" name="offer" checked selected onChange={() => {}} end={<span>£2.99</span>}>Football pack</ChoiceRow>
        <ChoiceRow type="radio" name="offer" checked={false} onChange={onChange}>Christmas Pass</ChoiceRow>
      </>,
    )
    const pass = screen.getByRole('radio', { name: 'Christmas Pass' })
    fireEvent.click(pass)
    expect(onChange).toHaveBeenCalledOnce()
    expect(screen.getByRole('radio', { name: /Football pack/ }).closest('label')?.className).toContain('ld-box-shadow')
    expect(pass.closest('label')?.className).not.toContain('ld-box-shadow')
  })
})

describe('the small pieces', () => {
  it('reads a code out letter by letter', () => {
    render(<LetterTiles text="BKTRM" label="Room code" />)
    expect(screen.getByRole('img', { name: 'Room code: B K T R M' })).toBeTruthy()
  })

  it('says the time as words, never a bar alone', () => {
    render(<TimerStrip totalMs={20_000} remainingMs={11_200} />)
    expect(screen.getByRole('img', { name: '12 of 20 seconds left' })).toBeTruthy()
    expect(screen.getByText('12s')).toBeTruthy()
  })

  it('shows minutes and seconds for a timer over a minute long', () => {
    render(<TimerStrip totalMs={150_000} remainingMs={124_100} />)
    expect(screen.getByText('2:05')).toBeTruthy()
  })

  it('names a token only when asked, and draws an away one dashed and empty', () => {
    const { container } = render(
      <>
        <Token color="red" label="Red counter" />
        <Token color="blue" dashed />
        <Tag tilt={4}>£2.99</Tag>
      </>,
    )
    expect(screen.getByRole('img', { name: 'Red counter' })).toBeTruthy()
    const away = container.querySelector('[aria-hidden="true"]') as HTMLElement
    expect(away.style.backgroundColor).toBe('transparent')
    expect(screen.getByText('£2.99').className).toContain('ld-tilt')
  })
})
