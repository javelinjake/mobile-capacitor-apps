import { mendingGame as game, mendingThings } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updatePrefs } from '@/lib/prefs'
import { labelOn, lookAt } from '@/world/art/big-days/mending-morning/paint'
import { planTable } from '@/world/art/big-days/mending-morning/table'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger-event'
import { openPage } from '../page'

/** Len’s glass on Mending Morning, with a finger: whatever you drag it over is there to be read, and it never talks over anybody. */

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('PointerEvent', FingerEvent)
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'mending-morning' } as const
const HERE = { room: 'street', at: { x: 16, y: 13 }, facing: 'up' } as const
const opened = () => openPage(PAGE, { save: { day: 6, minute: 9 * 60 + 5 }, here: HERE })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const said = () => screen.getAllByRole('status')[0]!.textContent

/** A finger, down over something on the thing on the table and on past it, without lifting. What was said on the way, once each. */
function dragOver(place: { x: number, y: number }): Set<string | null> {
  const canvas = screen.getByTestId('big-day-picture').querySelector('canvas')!
  const pixel = Number.parseFloat(canvas.style.width) / canvas.width
  const { middle } = planTable(canvas.width, canvas.height)
  const heard = new Set<string | null>()
  // The glass is a little above the finger, so the finger goes further down than what it is over.
  for (let past = -30; past <= 30; past += 6) {
    fireEvent.pointerMove(canvas, { clientX: (middle.x + place.x) * pixel, clientY: (middle.y + place.y + past) * pixel, buttons: 1 })
    heard.add(said())
  }
  return heard
}

describe('the glass, under a finger', () => {
  it('has the break read out as it goes over it, and what is on the back once the thing is turned over', () => {
    // 1. Set up: the first thing out of its bag
    const page = opened()
    const [thing] = game.mendingMorningFor(page.shown().save)
    const { sign, clue } = mendingThings[thing!.id]
    press('Open the bag')

    // 2. Do one thing: go over the break and then where the label would be, on the front, and over the label on the back
    const front = [lookAt(thing!), labelOn(thing!.id)].flatMap(place => [...dragOver(place)]).join()
    press('Turn it over')
    press('Look closer')
    const back = [...dragOver(labelOn(thing!.id))].join()

    // 3. Check: the break from the front, and the label with where it lives only from the back
    expect([front.includes(sign), front.includes(clue)]).toEqual([true, false])
    expect(back).toContain(clue)
  })

  it('says nothing over whoever is thanking you, once it is settled', () => {
    // 1. Set up: the first one, settled
    const [thing] = game.mendingMorningFor(opened().shown().save)
    press('Open the bag')
    press('Snapped')
    press(/^PETG/)
    const thanks = said()

    // 2. Do one thing: go over where it was broken with the glass
    const heard = dragOver(lookAt(thing!))

    // 3. Check: still the same words
    expect([...heard]).toEqual([thanks])
  })
})

describe('what you have been told', () => {
  it('is about this one, and not carried over from the last', () => {
    // 1. Set up: the first one turned over, heard about, and settled
    const page = opened()
    const second = game.mendingMorningFor(page.shown().save)[1]!
    press('Open the bag')
    press('Turn it over')
    press('Snapped')
    press(/^PETG/)
    press('Next, please')

    // 2. Do one thing: say what broke the next one without turning it over
    press('Open the bag')
    press('Snapped')

    // 3. Check: nobody has told you where it lives, so that is not what you are told now
    expect(said()).not.toContain(mendingThings[second.id].clue)
  })
})
