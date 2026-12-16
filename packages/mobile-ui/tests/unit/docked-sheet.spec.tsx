import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { DockedSheet } from '../../src'

// jsdom has no PointerEvent, so a pointer event made in a test would carry no position.
beforeAll(() => {
  globalThis.PointerEvent ??= class extends MouseEvent {
    pointerId: number
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init)
      this.pointerId = init.pointerId ?? 0
    }
  } as typeof PointerEvent
})

function sheet(height: 'half' | 'tall' = 'half') {
  const onHeightChange = vi.fn()
  const onClose = vi.fn()
  render(
    <DockedSheet title="Garage" height={height} onHeightChange={onHeightChange} onClose={onClose}>
      <p>Cars</p>
    </DockedSheet>,
  )
  return { onHeightChange, onClose, panel: screen.getByRole('region', { name: 'Garage' }) }
}

describe('dockedSheet', () => {
  it('opens another menu at its top, not where the last one was scrolled to', () => {
    const noop = () => {}
    const { rerender } = render(<DockedSheet title="Settings" height="half" onHeightChange={noop} onClose={noop}><p>Settings rows</p></DockedSheet>)
    const settings = screen.getByTestId('docked-sheet-body')
    settings.scrollTop = 400
    rerender(<DockedSheet title="Settings" height="tall" onHeightChange={noop} onClose={noop}><p>Settings rows</p></DockedSheet>)
    expect(screen.getByTestId('docked-sheet-body')).toBe(settings)
    rerender(<DockedSheet title="Track" height="tall" onHeightChange={noop} onClose={noop}><p>Track rows</p></DockedSheet>)
    expect(screen.getByTestId('docked-sheet-body')).not.toBe(settings)
    expect(screen.getByTestId('docked-sheet-body').scrollTop).toBe(0)
  })

  it('docks at half or most of the space, and takes focus without blocking what is above', () => {
    const { panel } = sheet()
    expect(panel.style.height).toBe('48%')
    expect(document.activeElement).toBe(panel)
    expect(panel.getAttribute('aria-modal')).toBeNull()
  })

  it('toggles its height from the handle, and closes from the button and Escape', () => {
    const { onHeightChange, onClose } = sheet()
    fireEvent.click(screen.getByRole('button', { name: 'Expand Garage' }))
    expect(onHeightChange).toHaveBeenCalledWith('tall')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('follows a drag on the handle: up to tall, down to half, down again to close', () => {
    const dragHandle = (name: string, dy: number) => {
      const handle = screen.getByRole('button', { name })
      fireEvent.pointerDown(handle, { clientY: 300, pointerId: 1 })
      fireEvent.pointerMove(handle, { clientY: 300 + dy, pointerId: 1 })
      fireEvent.pointerUp(handle, { clientY: 300 + dy, pointerId: 1 })
      fireEvent.click(handle)
    }
    const half = sheet('half')
    dragHandle('Expand Garage', -80)
    expect(half.onHeightChange).toHaveBeenCalledExactlyOnceWith('tall')
    dragHandle('Expand Garage', 80)
    expect(half.onClose).toHaveBeenCalledOnce()
  })

  it('shrinks a tall panel when dragged down', () => {
    const tall = sheet('tall')
    expect(tall.panel.style.height).toBe('82%')
    const handle = screen.getByRole('button', { name: 'Shrink Garage' })
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientY: 200, pointerId: 1 })
    expect(tall.onHeightChange).toHaveBeenCalledExactlyOnceWith('half')
    expect(tall.onClose).not.toHaveBeenCalled()
  })
})
