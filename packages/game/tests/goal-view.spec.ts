import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { GoalView } from '../src/GoalView'

const props = { rows: 1, columns: 3, labels: ['Left', 'Middle', 'Right'], picked: null, marker: 'ball' as const }

function pitchClass(element: ReactElement) {
  return (element.props as { className: string }).className
}

describe('goalView', () => {
  it('paints the pitch with theme tokens only, so it works in any app', () => {
    expect(pitchClass(GoalView(props))).toContain('bg-success')
    expect(pitchClass(GoalView({ ...props, danger: true }))).toContain('bg-error text-error-content')
    expect(pitchClass(GoalView(props))).not.toMatch(/tile-|#[0-9a-f]{3,6}/i)
  })
})
