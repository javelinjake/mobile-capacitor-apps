import type { Save } from '@ld/little-fixing-core'
import { chapterWords, MORE_TO_COME } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { UP_TO_THE_RING, winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { goneIn } from '../down-the-line'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(cleanup)

const names = () => within(screen.getByRole('list', { name: 'The story so far' })).getAllByRole('heading').map(({ textContent }) => textContent)
const LIGHT = chapterWords('other-light')!

describe('the story so far', () => {
  it.each<[string, Partial<Save>]>([
    ['the first morning', {}],
    ['the week the tram ran', { fitted: goneIn(['gate-handle', 'tram-lever']) }],
    ['January', winterSave()],
    ['the end of all there is', winterSave([...UP_TO_THE_RING, 'skerry-handle'], { seen: ['merrin-comes-over'] })],
  ])('always says that there is more to come, and never the name of what is next (%s)', (_, save) => {
    // 1. Set up: somewhere in the story
    openPage({ kind: 'story' }, { save })

    // 2. Do one thing: read the page
    const told = names()

    // 3. Check: the line is there, at most one chapter is still to come, and that one is only called “Next”
    screen.getByText(MORE_TO_COME)
    const next = [...document.querySelectorAll('.lf-story [data-progress="to-come"]')]
    expect(next.length).toBeLessThanOrEqual(1)
    expect(next.map(item => item.querySelector('h2')!.textContent)).toEqual(next.map(() => 'Next'))
    expect(told.length).toBeGreaterThan(0)
  })

  it('opens at the chapter you are in, and shuts again, whatever the browser gives back for having scrolled', () => {
    // 1. Set up: January, a dozen chapters in, in a browser that answers with a promise
    const scrolled: string[] = []
    const before = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.querySelector('h2')!.textContent)
      return Promise.resolve() as unknown as void
    }

    // 2. Do one thing: open the page, and shut it
    openPage({ kind: 'story' }, { save: winterSave() })
    const shut = () => cleanup()

    // 3. Check: it went to The Other Light and nowhere else, and nothing came loose
    expect(scrolled).toEqual([LIGHT.name])
    expect(shut).not.toThrow()
    Element.prototype.scrollIntoView = before
  })

  it('does not say what comes after the light until it has', () => {
    // 1. Set up: the first morning
    openPage({ kind: 'story' })

    // 2. Do one thing: look for it
    const page = screen.getByRole('dialog').textContent

    // 3. Check: neither its name nor anybody in it
    expect(page).not.toContain(LIGHT.name)
    expect(page).not.toMatch(/Merrin|Skerry/)
  })

  it('counts the jobs of the chapter you are in', () => {
    // 1. Set up: The Other Light, with four of its eight in
    openPage({ kind: 'story' }, { save: winterSave(UP_TO_THE_RING.slice(0, 4)) })

    // 2. Do one thing: find where you are
    const now = document.querySelector('.lf-story [aria-current="step"]:last-of-type')!.textContent

    // 3. Check: that one, and how far through it you are
    expect(now).toContain(LIGHT.name)
    expect(now).toContain('4 of 8 mended')
  })

  it('is at the end of the map, past the edge of the paper, and needs no fifth tab', () => {
    // 1. Set up: the notebook, open at the map
    const { shown } = openPage({ kind: 'notebook' })
    const tabs = screen.getAllByRole('radio')
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }))
    screen.getByRole('img', { name: /half an island, in pencil/ })

    // 2. Do one thing: press the button under it
    fireEvent.click(screen.getByRole('button', { name: 'The story so far' }))

    // 3. Check: four tabs, and the story is open
    expect(tabs).toHaveLength(4)
    expect(shown().page?.kind).toBe('story')
  })
})
