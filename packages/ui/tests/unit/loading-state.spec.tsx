import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoadingState } from '../../src/primitives'

describe('loadingState', () => {
  it('fills the screen on its own', () => {
    render(<LoadingState message="Opening…" />)
    expect(screen.getByRole('status').textContent).toBe('Opening…')
    expect(screen.getByRole('status').className).toContain('min-h-dvh')
  })

  it('is a short block with no background when one part of a screen waits', () => {
    render(<LoadingState inline message="Drawing the table…" />)
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('Drawing the table…')
    expect(status.className).not.toContain('min-h-dvh')
    expect(status.className).not.toContain('bg-')
  })
})
