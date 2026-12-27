import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { bigDays, decodeSave, firstDayOf, scenes, setUps, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

/**
 * The app is shut in the middle of a page, by the battery or by somebody’s mum, and opened again the same day. Every big day
 * there is goes on from where it was, and one with nothing left to do in it says so before the last button is pressed.
 */

beforeEach(() => {
  standInCanvas()
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const everywhere = village.areas.map(({ id }) => id)
const mended = Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
const seen = scenes.map(({ id }) => id)
/** Every one but the Clocks, which have a page for each clock and nothing half done in any of them. */
const each = bigDays.filter(({ id }) => id !== 'clocks-forward').map(big => [big.name, big] as const)

const find = (selector: string) => document.querySelector<HTMLElement>(selector)
/** What somebody presses who wants to get on with it, where A by itself would only go on looking, or drawing the same square. Null is A. */
const GETTING_ON: Record<string, (hasBegun: boolean) => HTMLElement | null> = {
  'mending-morning': () => find('.lf-foot .btn-primary') ? null : find('button.lf-way[id^="lf-way-"]'),
  'long-table': hasBegun => screen.queryByRole('button', { name: hasBegun ? 'Pour the gravy' : 'Put a ring under' }),
  'waking-the-trees': () => find('[data-arrows] > :not([inert]) [id^="lf-way-beat-"]:not(:disabled)'),
  'lantern-walk': hasBegun => hasBegun ? find('#lf-way-light') : null,
  'longest-night': () => find('#lf-way-finish'),
}
/** Three rosettes, before the button will go. */
function putTheRosettesOn() {
  if (screen.queryByRole('button', { name: 'That’s it' })?.getAttribute('aria-disabled') === 'true')
    screen.getAllByRole('button', { name: /’s, / }).slice(0, 3).forEach(button => fireEvent.click(button))
}

describe.each(each)('%s, shut half way', (_, big) => {
  const { id, opens } = big
  const starts = setUps[id]!.things.find(thing => thing.starts)!
  const today = { day: firstDayOf(big), minute: opens + 5, open: everywhere, hasTicket: true, fitted: mended, seen }

  function opened(before?: Save) {
    const page = openPage({ kind: 'big-day', day: id, thing: starts.id } as AppPage, { save: { ...today, ...before }, here: { room: starts.room, at: { x: starts.at[0], y: starts.at[1] + starts.at[3] }, facing: 'up' } })
    const goesOn = () => page.shown().page !== null
    /** Presses whatever is next, and says what was kept just before. */
    const pressOn = (): Save => {
      putTheRosettesOn()
      const { save } = page.shown()
      fireEvent.click(GETTING_ON[id]?.(save.bigDays[id] !== undefined) ?? mainButton(page.container, LOOK_FIRST)!)
      act(() => vi.advanceTimersByTime(1500))
      return save
    }
    return { ...page, goesOn, pressOn }
  }
  /** Written down and read back in, as it is when the app is opened. */
  function readBack(save: Save): Save {
    const read = decodeSave(village, JSON.parse(JSON.stringify(save)))
    if (!read.ok)
      throw new Error(read.detail)
    return read.value
  }

  it('comes to the same end however often the app is shut on the way, and is over by the time the last button is pressed', () => {
    // 1. Set up: the page, and every different place there is on the way through it
    vi.useFakeTimers()
    let page = opened()
    const kept: Save[] = []
    let last = page.shown().save
    for (let presses = 0; page.goesOn() && presses < 300; presses++) {
      last = page.pressOn()
      const { save } = page.shown()
      if (save.bigDays[id]?.isGoing && JSON.stringify(save.bigDays[id]) !== JSON.stringify(kept.at(-1)?.bigDays[id]))
        kept.push(save)
    }
    const wentRight = page.shown().save.bigDays[id]
    const half = kept.filter(save => !save.bigDays[id]!.isOver)

    // 2. Do one thing: at each of them, shut the app, open it, and go on to the end
    const ends = half.map((save) => {
      cleanup()
      page = opened(readBack(save))
      for (let presses = 0; page.goesOn() && presses < 300; presses++)
        page.pressOn()
      return page.shown().save.bigDays[id]
    })

    // 3. Check: the same end as if it had never been shut, and nothing left to do by the time the last button was pressed
    expect(wentRight?.isGoing).toBeUndefined()
    expect(last.bigDays[id]?.isOver).toBe(true)
    expect(half.length).toBeGreaterThan(0)
    expect(ends).toEqual(ends.map(() => wentRight))
  }, 60_000)
})
