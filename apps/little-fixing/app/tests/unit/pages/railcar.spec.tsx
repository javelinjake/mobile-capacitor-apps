import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { arriving, partsOf, scenes, villages, villageStories } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { goneIn, LANE, railcarSave, STATION } from '../down-the-line'
import { openPage } from '../page'

afterEach(cleanup)

const { nobodyKnows, before } = villageStories['much-rattling'].known
const openRailcar = (save: Partial<Save>, here: Kept['here'] = STATION) => openPage({ kind: 'railcar' }, { save, here })
const buttons = () => screen.getAllByRole('button').map(({ textContent }) => textContent)

describe('the railcar page', () => {
  it('says how long it takes and when it goes, and what anybody knows about the other end', () => {
    // 1. Set up: Arthur’s yard at ten in the morning, and somebody who has never been
    openRailcar(railcarSave())

    // 2. Do one thing: read it
    const words = screen.getByText(/each way/).textContent

    // 3. Check: an hour, eight until six, and very little is known about Much Rattling
    expect(words).toBe('1 hour each way. Out from 8:00am until 6:00pm, and home whenever you like.')
    expect(buttons()).toEqual([`Much Rattling${nobodyKnows}`, 'Stay here'])
  })

  it('knows more once you have been, and how far you have got', () => {
    // 1. Set up: three of the eleven are in
    openRailcar(railcarSave(3))

    // 2. Do one thing: read what is on the button
    const [there] = buttons()

    // 3. Check: the trouble it is in, and three of eleven
    expect(there).toBe(`Much Rattling${before}3 of 11 mended`)
  })

  it('says only that a village is finished while there is another to mend, so the new one is not off the bottom', () => {
    // 1. Set up: Much Rattling and Nether Creak all done, and Great Wobbling not been to, and then all three done
    const done = villages.filter(({ id }) => id !== 'great-wobbling')
    const save = railcarSave(11, { day: 45, seen: [...scenes.map(({ id }) => id).filter(id => id !== arriving('great-wobbling')), ...done.map(({ id }) => arriving(id))] })
    const two = { ...save, fitted: { ...save.fitted, ...goneIn(done.flatMap(partsOf), 33) } }
    const three = { ...two, seen: [...two.seen!, arriving('great-wobbling')], fitted: { ...two.fitted, ...goneIn(villages.flatMap(partsOf), 33) } }

    // 2. Do one thing: read the page for each
    openRailcar(two)
    const before = buttons()
    cleanup()
    openRailcar(three)
    const after = buttons()

    // 3. Check: the first two are short and the third is not, and once there is nothing left to do each has its line back
    expect(before).toEqual(['Much RattlingAll 11 mended', 'Nether CreakAll 11 mended', `Great Wobbling${villageStories['great-wobbling'].known.nobodyKnows}`, 'Stay here'])
    expect(after).toEqual([...villages.map(({ id, name }) => `${name}${villageStories[id].known.after}All 11 mended`), 'Stay here'])
  })

  it('has room for all three villages, by saying less about the ones you have been to', () => {
    // 1. Set up: a few things mended at Much Rattling and at Nether Creak, neither of them finished, and nobody ahead of you to anywhere
    const save = railcarSave(3, { day: 45, seen: scenes.map(({ id }) => id).filter(id => id !== arriving('great-wobbling')) })

    // 2. Do one thing: read what is on the buttons
    openRailcar(save)
    const said = buttons()

    // 3. Check: how far you have got at the first two, and everything there is to know about the new one
    expect(said).toEqual(['Much Rattling3 of 11 mended', 'Nether Creak0 of 11 mended', `Great Wobbling${villageStories['great-wobbling'].known.nobodyKnows}`, 'Stay here'])
  })

  it('sits the stops closer together once there are three villages, and only then', () => {
    // 1. Set up: a line that goes to all three, and one that only goes to the first two
    const lines = [railcarSave(3, { day: 45 }), railcarSave(2, { day: 30 })]

    // 2. Do one thing: open the page on each, and count the stops that are close together
    const close = lines.map((save) => {
      openRailcar(save)
      const count = document.querySelectorAll('.lf-stop[data-tight]').length
      cleanup()
      return count
    })

    // 3. Check: home and all three of them, and then none at all
    expect(close).toEqual([4, 0])
  })

  it('will not go out after six, and says when it will', () => {
    // 1. Set up: a quarter past six, in the yard
    openRailcar(railcarSave(3, { minute: 18 * 60 + 15 }))

    // 2. Do one thing: look for what can be pressed
    const found = buttons()

    // 3. Check: only staying, and the next one is in the morning
    expect(found).toEqual(['Stay here'])
    screen.getByText('The next one out is at 8:00am.')
  })

  it('always takes you home, however late it has got', () => {
    // 1. Set up: twenty past eleven at night, in the lane
    const { session, shown } = openRailcar(railcarSave(3, { minute: 23 * 60 + 20 }), LANE)

    // 2. Do one thing: choose home
    fireEvent.click(screen.getByRole('button', { name: /^Little Fixing/ }))

    // 3. Check: you are on your way
    expect(session.isRiding).toBe(true)
    expect(shown().page).toBeNull()
  })

  it('says so if everybody is waiting for you, at both ends of the line', () => {
    // 1. Set up: all eleven in and the last scene still to come, in the yard, and then in the lane
    const save = railcarSave(11, { seen: ['did-it-strike', 'that-was-it'] })

    // 2. Do one thing: read the page at each end
    openRailcar(save)
    const [there] = buttons()
    cleanup()
    openRailcar(save, LANE)

    // 3. Check: it is on the button to Much Rattling, and where you are once you are in it
    expect(there).toBe('Much RattlingEverybody’s out by the clock tower.All 11 mended')
    screen.getByText('You’re here. Everybody’s out by the clock tower.')
  })

  it('lets you stay', () => {
    // 1. Set up: in the yard
    const { session, shown } = openRailcar(railcarSave())

    // 2. Do one thing: change your mind
    fireEvent.click(screen.getByRole('button', { name: 'Stay here' }))

    // 3. Check: no page and no railcar
    expect([shown().page, session.isRiding]).toEqual([null, false])
  })
})
