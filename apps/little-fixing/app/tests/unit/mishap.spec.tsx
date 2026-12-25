import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Mishap } from '@/app/Mishap'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('says so, with a way back, when a page breaks', () => {
  // 1. Set up: a page that cannot be drawn
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const Broken = () => {
    throw new Error('no such page')
  }

  // 2. Do one thing: draw it
  render(<Mishap><Broken /></Mishap>)

  // 3. Check: words, and one button
  expect(screen.getByRole('alert').textContent).toContain('Your village is still here.')
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Carry on'])
})
