import type { Save } from '@ld/little-fixing-core'
import { bearWords, bigDayWords, cushionWords, feteWaves, feteGame as game, hooplaWords } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const HERE = { room: 'street', at: { x: 5, y: 18 }, facing: 'up' } as const
const words = bigDayWords.fete!
const opened = (thing: game.StallId, save: Partial<Save> = {}) => openPage({ kind: 'big-day', day: 'fete', thing }, { save: { day: 20, minute: 13 * 60 + 5, open: ['home', 'street'], ...save }, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const how = ({ shown }: Page) => shown().save.bigDays.fete
const title = () => screen.getByRole('heading', { level: 1 }).textContent
const arrow = (page: Page, key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })

/** Says that it is this long, on the slider. */
function guess(mm: number) {
  fireEvent.change(screen.getByRole('slider'), { target: { value: String(mm) } })
  press('That’s my guess')
}

/** Over each of the first three pegs, having looked at the flag. */
function throwAll(page: Page, aims: game.Throw[]) {
  let at: game.Throw = { left: 0, hard: 3 }
  for (const aim of aims) {
    for (let step = 0; step < Math.abs(aim.left - at.left); step++)
      arrow(page, aim.left < at.left ? 'ArrowLeft' : 'ArrowRight')
    for (let step = 0; step < Math.abs(aim.hard - at.hard); step++)
      arrow(page, aim.hard < at.hard ? 'ArrowDown' : 'ArrowUp')
    press('Throw')
    at = aim
  }
}

function nameIt(name: string) {
  press(name)
  press('That’s it')
}

describe('the Fete', () => {
  it('has a rosette at all three stalls for somebody who thinks, with no timing in any of it', () => {
    // 1. Set up: the cushion, and what there is to know: how many rings long it looks, the flag, and what three people were told
    const page = opened('length')
    const { save } = page.shown()
    const hoopla = game.hooplaFor(save)

    // 2. Do one thing: go round all of it
    guess(game.inRings(game.cushionFor(save).long) * game.RING)
    press('On to the hoopla')
    throwAll(page, [0, 1, 2].map(peg => game.throwFor(hoopla, peg)))
    press('On to the bear')
    nameIt(game.bearFor(save).right)
    press('Show Mrs Lall')

    // 3. Check: three rosettes, which Mrs Lall has something to say about, and it is an hour later
    expect(how(page)).toMatchObject({ went: 'three', place: 3 })
    expect(page.shown().page).toBeNull()
    expect(page.shown().line?.words).toBe(words.ends.three!.says[0]!.words)
    expect(page.shown().save.minute).toBe(14 * 60 + 5)
  })

  it('ends with a coconut for somebody who wins nothing at all', () => {
    // 1. Set up: the bear first, and the wrong name for it
    const page = opened('bear')
    const { names, right } = game.bearFor(page.shown().save)

    // 2. Do one thing: get all three as wrong as they go
    nameIt(names.find(name => name !== right)!)
    press('On to the cushion')
    guess(game.LONGEST)
    press('On to the hoopla')
    throwAll(page, [{ left: -4, hard: 1 }, { left: -4, hard: 1 }, { left: -4, hard: 1 }])
    press('Show Mrs Lall')

    // 3. Check: that is an ending as well, with a prize
    expect(how(page)?.went).toBe('none')
    expect(page.shown().line?.words).toBe(words.ends.none!.says[0]!.words)
  })

  it('opens at the stall you walked up to, and at one you have not been to once you have been there', () => {
    // 1. Set up: somebody at the hoopla, and somebody at the bear who has named it
    opened('hoopla')
    const first = title()
    cleanup()
    const { went, place, answer } = game.howItWent({ bear: 'won' })
    opened('bear', { bigDays: { fete: { year: 1, went, place, answer, isGoing: true } } })

    // 2. Do one thing: read what it says at the top of the second
    const second = title()

    // 3. Check: the hoopla, and then the next stall along from the bear, with the rosette pinned up
    expect(first).toBe('Hoopla')
    expect(second).toBe('Guess the length')
    expect(screen.getByRole('img', { name: /You have a rosette for name the bear\./ })).toBeTruthy()
  })

  it('keeps what you have done when you wander off half way, and is still there when you come back', () => {
    // 1. Set up: the bear, named, and the page put away
    const page = opened('bear')
    nameIt(game.bearFor(page.shown().save).right)
    act(() => page.session.pressB())
    const { save, page: open } = page.shown()

    // 2. Do one thing: walk up to the bear again
    cleanup()
    opened('bear', { bigDays: save.bigDays })

    // 3. Check: the page shut without a word, the rosette is yours, and it is the next stall that opens
    expect(open).toBeNull()
    expect(game.rosettesOf(save)).toEqual({ bear: 'won' })
    expect(title()).not.toBe('Name the bear')
  })

  it('says who was nearest, whoever it was, and has somebody wave from the next stall', () => {
    // 1. Set up: the cushion, and the best guess that is not yours
    const page = opened('length')
    const cushion = game.cushionFor(page.shown().save)
    const { who, says } = game.nearestOf(cushion)

    // 2. Do one thing: say something daft
    guess(game.LONGEST)

    // 3. Check: how long it was, who had it and with what, what Len says to you, and Wren shouting
    expect(screen.getByText(`It’s ${cushion.long} mm. ${who} was nearest, with ${says}.`)).toBeTruthy()
    expect(screen.getByText(new RegExp(cushionWords.lost.words.slice(0, 20)))).toBeTruthy()
    expect(screen.getByText(new RegExp(feteWaves.hoopla.words.slice(0, 12)))).toBeTruthy()
  })

  it('tells you how long it looks in rings, and lets somebody who has measured a lot see it on the strip', () => {
    // 1. Set up: somebody who has never measured anything, and somebody who has measured most of the village
    const page = opened('length')
    const rings = game.inRings(game.cushionFor(page.shown().save).long)
    const picture = screen.getByRole('img', { name: /cushion/ }).getAttribute('aria-label')
    const without = screen.queryByText(new RegExp(cushionWords.eye.words.slice(0, 16)))
    cleanup()

    // 2. Do one thing: have the second of them look
    opened('length', { measured: Array.from({ length: 30 }, (_, index) => `part-${index}`) })

    // 3. Check: both can win it by reading, and the second has an eye for it
    expect(picture).toContain('rings long')
    expect(rings).toBeGreaterThan(0)
    expect(without).toBeNull()
    expect(screen.getByText(new RegExp(cushionWords.eye.words.slice(0, 16)))).toBeTruthy()
  })

  it('has the ring go where you threw it, and says which way it missed', () => {
    // 1. Set up: the hoopla, with your aim on a peg, and no thought for the wind
    const page = opened('hoopla')
    const hoopla = game.hooplaFor(page.shown().save)
    const { across, along } = hoopla.pegs[4]!

    // 2. Do one thing: throw it straight at the far one
    throwAll(page, [{ left: across, hard: along }])

    // 3. Check: the wind has had it, or it went over something else on the way, and either way you are told
    const landed = game.throwRing(hoopla, { left: across, hard: along }, game.STEADY, [])
    const said = landed.peg === null ? hooplaWords.missed[game.missedBy(hoopla, landed)] : hooplaWords.prizes[hoopla.pegs[landed.peg]!.prize].won
    expect(landed.peg).not.toBe(4)
    expect(screen.getByText(new RegExp(said.words.slice(0, 20).replace(/[?.!]/g, '.')))).toBeTruthy()
  })

  it('has your hand hold still for good once you lean in, and there is nothing to lean with when the lights are steady', () => {
    // 1. Set up: the hoopla with steady lights, and then without
    opened('hoopla')
    const steady = screen.queryByRole('button', { name: 'Lean in' })
    cleanup()
    updatePrefs({ isSteady: false })
    opened('hoopla')

    // 2. Do one thing: lean in
    press('Lean in')

    // 3. Check: one never sways, and the other has stopped
    expect(steady).toBeNull()
    expect(screen.getByRole('button', { name: 'Leaning in' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('can be named with nothing but A and the arrows, and A is only ever one button', () => {
    // 1. Set up: the bear, and A pressed on each of the three who know something
    const page = opened('bear')
    const pressA = () => fireEvent.click(mainButton(page.container, LOOK_FIRST)!)
    pressA()
    pressA()
    pressA()
    const notes = within(screen.getByRole('group', { name: 'People who know something' })).queryAllByText('Ask')

    // 2. Do one thing: press A on a name, and again on the button that comes up
    pressA()
    const [name] = game.bearFor(page.shown().save).names
    const tried = screen.getByText(bearWords.tries[name!]!)
    pressA()

    // 3. Check: all three were asked, the name was tried on, and the envelope is open
    expect(notes).toEqual([])
    expect(tried).toBeTruthy()
    expect(game.rosettesOf(page.shown().save).bear).toBeDefined()
  })

  it('always has somebody else who picked the same name as you', () => {
    // 1. Set up: the bear, and any of the nine
    const page = opened('bear')
    const { names, alsoPicked } = game.bearFor(page.shown().save)

    // 2. Do one thing: give it the fourth
    nameIt(names[3]!)

    // 3. Check: they say so
    const line = bearWords.also[alsoPicked[names[3]!]!]!
    expect(screen.getByText(new RegExp(line.words.slice(0, 16)))).toBeTruthy()
  })
})
