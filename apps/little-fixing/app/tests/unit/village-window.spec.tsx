import type { WorldOptions } from '@/world/world'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VillageWindow } from '@/features/village/VillageWindow'
import { newGame, playerOf } from './play'

/** Stands in for Phaser: remembers each picture that was started, and what became of it. */
const pictures = vi.hoisted(() => [] as { options: WorldOptions, resize: ReturnType<typeof vi.fn>, destroy: ReturnType<typeof vi.fn> }[])
vi.mock('@/world/world', () => ({
  createWorld: (options: WorldOptions) => {
    const picture = { options, resize: vi.fn(), destroy: vi.fn(), tileAt: () => ({ x: 9, y: 8 }) }
    pictures.push(picture)
    return picture
  },
}))

const upright = { shape: 'upright', pixel: 6, scale: 2, width: 179, height: 170, nameplate: true } as const
const sideways = { ...upright, shape: 'sideways', width: 422, height: 195 } as const
const { session } = newGame()
function Village({ view, aside = 0, tapsGround = true }: { view: typeof upright | typeof sideways, aside?: number, tapsGround?: boolean }) {
  return <VillageWindow ref={null} session={session} box={{ left: 0, top: 0, width: 358, height: 340 }} view={view} bottomRoom={0} wordsRoom={0} aside={aside} isCalm={false} tapsGround={tapsGround} />
}

beforeEach(() => {
  pictures.length = 0
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const wait = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))

describe('the picture of the village', () => {
  it('is the same picture when the phone is turned, only a different size', async () => {
    // 1. Set up: the village, upright
    const { rerender } = render(<Village view={upright} />)
    await wait(0.1)

    // 2. Do one thing: turn the phone
    rerender(<Village view={sideways} />)

    // 3. Check: one picture, resized, and never taken down
    expect(pictures).toHaveLength(1)
    expect(pictures[0]!.resize).toHaveBeenLastCalledWith(sideways)
    expect(pictures[0]!.destroy).not.toHaveBeenCalled()
  })

  it('slides out from under a page, by the same distance on the screen whatever the size of the art', async () => {
    // 1. Set up: sideways, with two points to an art pixel
    const { rerender } = render(<Village view={sideways} />)
    await wait(0.1)
    const before = pictures[0]!.options.aside()

    // 2. Do one thing: a page takes 420 points on the right, so the middle of what is left is 210 along
    rerender(<Village view={sideways} aside={210} />)

    // 3. Check: 210 points is 105 art pixels
    expect([before, pictures[0]!.options.aside()]).toEqual([0, 105])
  })

  it('acts as a finger lands', async () => {
    // 1. Set up: the village, with Bex on her first line
    render(<Village view={upright} />)
    await wait(0.1)
    const { line } = session.getShown()
    const village = screen.getByTestId('village')

    // 2. Do one thing: tap it
    fireEvent.pointerDown(village, { clientX: 50, clientY: 50 })

    // 3. Check: she went on at once
    expect(session.getShown().line).not.toBe(line)
  })

  it('walks you to open ground, unless you asked it not to', async () => {
    // 1. Set up: nobody talking, and a player who has switched that off
    playerOf(session).listen()
    const { rerender } = render(<Village view={sideways} tapsGround={false} />)
    await wait(0.1)
    const tap = () => {
      fireEvent.pointerDown(screen.getByTestId('village'), { clientX: 50, clientY: 50 })
      return session.walker.isFollowing
    }
    const off = tap()

    // 2. Do one thing: switch it on
    rerender(<Village view={sideways} />)

    // 3. Check: the same tap did nothing, and now sets you off
    expect([off, tap()]).toEqual([false, true])
  })

  it('offers to start again when the picture breaks, instead of standing frozen', async () => {
    // 1. Set up: the village, and a frame that goes wrong
    render(<Village view={upright} />)
    await wait(0.1)
    act(() => pictures[0]!.options.onTrouble())

    // 2. Do one thing: press "Try again"
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await wait(0.1)

    // 3. Check: the old picture is gone, there is a new one, and the words are not in the way
    expect(pictures[0]!.destroy).toHaveBeenCalled()
    expect(pictures).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('waits a moment for the phone to give its graphics back, then draws a new picture', async () => {
    // 1. Set up: the graphics go, and come straight back
    render(<Village view={upright} />)
    await wait(0.1)
    act(() => pictures[0]!.options.onLost(true))
    const covered = screen.queryByText('Printing the village…') !== null
    act(() => pictures[0]!.options.onLost(false))
    await wait(5)
    const afterAMoment = pictures.length

    // 2. Do one thing: lose them again, and this time they stay gone
    act(() => pictures[0]!.options.onLost(true))
    await wait(5)

    // 3. Check: the same picture the first time, one new one the second, and nothing left covering it
    expect([covered, afterAMoment, pictures.length]).toEqual([true, 1, 2])
    expect(pictures[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Printing the village…')).toBeNull()
  })
})
