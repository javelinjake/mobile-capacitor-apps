import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SaveProblem } from '../../src'

const words = { future: 'Update from the store.', corrupt: 'Both copies are damaged.', startAgain: 'Start a new field' }

describe('saveProblem', () => {
  it('offers nothing that could harm a save from a newer version', () => {
    render(<SaveProblem kind="future" words={words} onStartAgain={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Update the game' })).toBeTruthy()
    expect(screen.getByText('Update from the store.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Start a new field' })).toBeNull()
  })

  it('starts again from a damaged save only after asking', () => {
    const onStartAgain = vi.fn()
    render(<SaveProblem kind="corrupt" words={words} onStartAgain={onStartAgain} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start a new field' }))
    expect(onStartAgain).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Delete and start again' }))
    expect(onStartAgain).toHaveBeenCalledOnce()
  })
})
