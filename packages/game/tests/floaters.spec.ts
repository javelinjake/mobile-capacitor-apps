// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { Floaters } from '../src'

const options = { className: 'floater', kinds: { coin: { px: 60, ms: 600 }, big: { px: 90, ms: 900 } }, pool: 3 }

describe('floaters', () => {
  it('shows words from a fixed pool, the oldest giving way to the newest', () => {
    const layer = document.createElement('div')
    const floaters = new Floaters(layer, options)
    for (const text of ['1', '2', '3', '4'])
      floaters.show(10, 20, text, 'coin')
    expect([...layer.children].map(({ textContent }) => textContent)).toEqual(['4', '2', '3'])
  })

  it('says which kind each is, for the app to style, and cleans up after itself', () => {
    const layer = document.createElement('div')
    const floaters = new Floaters(layer, options)
    floaters.show(0, 0, 'Pop!', 'big')
    expect((layer.firstElementChild as HTMLElement).dataset.kind).toBe('big')
    floaters.dispose()
    expect(layer.children).toHaveLength(0)
  })
})
