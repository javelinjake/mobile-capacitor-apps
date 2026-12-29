// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let lost: (() => void)[] = []
let disposed = 0
const build = vi.fn((_canvas: HTMLCanvasElement, onLost: () => void) => {
  lost.push(onLost)
  return { dispose: () => void disposed++ }
})

async function mount(webgl: boolean) {
  vi.resetModules()
  HTMLCanvasElement.prototype.getContext = vi.fn(() => webgl ? { getExtension: () => null } : null) as never
  const { useStageCanvas } = await import('../src/use-stage-canvas')
  function Screen() {
    const { stage, canvas } = useStageCanvas({ build })
    if (!canvas)
      return <p>plain</p>
    return <canvas key={canvas.key} ref={canvas.ref} data-live={stage !== null} />
  }
  return render(<Screen />)
}

describe('useStageCanvas', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    lost = []
    disposed = 0
    build.mockClear()
  })
  afterEach(() => vi.useRealTimers())

  it('builds the stage once on its canvas and disposes of it when the screen goes', async () => {
    const { container, unmount } = await mount(true)
    expect(container.querySelector('canvas')?.dataset.live).toBe('true')
    expect(build).toHaveBeenCalledTimes(1)
    unmount()
    expect(disposed).toBe(1)
  })

  it('builds again on a fresh canvas when the phone takes the graphics away', async () => {
    const { container } = await mount(true)
    const before = container.querySelector('canvas')
    act(() => lost.at(-1)!())
    expect(container.querySelector('canvas')?.dataset.live).toBe('false')
    act(() => void vi.advanceTimersByTime(500))
    expect(container.querySelector('canvas')).not.toBe(before)
    expect(container.querySelector('canvas')?.dataset.live).toBe('true')
    expect(disposed).toBe(1)
  })

  it('settles for the plain view after losing them too many times in a row', async () => {
    const { container } = await mount(true)
    for (let i = 0; i < 5; i++) {
      act(() => lost.at(-1)!())
      act(() => void vi.advanceTimersByTime(500))
    }
    expect(container.textContent).toBe('plain')
  })

  it('never tries where there is no 3D at all', async () => {
    const { container } = await mount(false)
    expect(container.textContent).toBe('plain')
    expect(build).not.toHaveBeenCalled()
  })
})
