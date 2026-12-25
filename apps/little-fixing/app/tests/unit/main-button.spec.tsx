import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'

afterEach(cleanup)

const page = (foot: React.ReactNode) => render(<div className="lf-foot">{foot}</div>).container
const sleep = <button type="button" className="btn btn-primary">Sleep until 7</button>

describe('the button A presses on a page', () => {
  it('is the main one in the foot, once there has been time to look', () => {
    // 1. Set up: a page with one main button, and one that is not
    const open = page([<button key="b" type="button" className="btn btn-outline">Stay up</button>, <span key="a">{sleep}</span>])

    // 2. Do one thing: ask just before half a second, and just after
    const [early, later] = [LOOK_FIRST - 1, LOOK_FIRST].map(openFor => mainButton(open, openFor)?.textContent)

    // 3. Check: nothing, and then that one
    expect([early, later]).toEqual([undefined, 'Sleep until 7'])
  })

  it.each<[string, React.ReactNode]>([
    ['there are two of them', [<span key="1">{sleep}</span>, <span key="2">{sleep}</span>]],
    ['there is none', <button key="1" type="button" className="btn btn-accent">Buy it for £4.99</button>],
    ['it is off', <button key="1" type="button" className="btn btn-primary" disabled>Print it</button>],
    ['it is off, but still says why', <button key="1" type="button" className="btn btn-primary" aria-disabled="true">Print it</button>],
  ])('is nothing when %s', (_, foot) => {
    // 1. Set up: a page like that
    const open = page(foot)

    // 2. Do one thing: ask, with all the time in the world
    const button = mainButton(open, 60_000)

    // 3. Check: nothing
    expect(button).toBeNull()
  })

  it('is one that is marked, on a page with no foot', () => {
    // 1. Set up: the title page, whose first button is marked
    const { container } = render(
      <>
        <button type="button" data-main>Carry on</button>
        <button type="button">New game</button>
      </>,
    )

    // 2. Do one thing: ask
    const button = mainButton(container, LOOK_FIRST)

    // 3. Check: that one
    expect(button?.textContent).toBe('Carry on')
  })
})
