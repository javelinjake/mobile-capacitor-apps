import { ENDING_IDS, REGULAR_IDS } from '@ld/any-other-business-core'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Portrait } from '@/components/birds/Portrait'
import { EndingPicture } from '@/components/pictures/endings'

afterEach(cleanup)

/** A drawing with nothing in it, or a sum in it that came to nothing. */
function expectDrawn(html: string, what: string) {
  expect(html.length, what).toBeGreaterThan(400)
  expect(html, what).not.toMatch(/NaN|undefined/)
}

describe('the drawings', () => {
  it('has a portrait of every regular', () => {
    for (const id of REGULAR_IDS)
      expectDrawn(render(<Portrait id={id} />).container.innerHTML, id)
  })

  it('has a picture for every ending', () => {
    for (const id of ENDING_IDS)
      expectDrawn(render(<EndingPicture id={id} />).container.innerHTML, id)
  })

  // Next to a name the picture is decoration. On its own it has to say who it is.
  it('only names a portrait when asked to', () => {
    render(<Portrait id="gerald" />)
    expect(screen.queryByRole('img')).toBeNull()
    render(<Portrait id="gerald" isNamed />)
    expect(screen.getByRole('img', { name: 'Gerald' })).toBeDefined()
  })
})
