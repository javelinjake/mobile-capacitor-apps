import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { lightAt, monthOf, MONTHS } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { isDusk, isGold, isNight, starlight } from '@/world/places/hill-helpers'
import { windowsAt } from '@/world/places/works-light'

const start = newGame(1).save
/** The first of each month, at a time of day. */
const inMonth = (month: typeof MONTHS[number], hour: number): Save => ({ ...start, day: MONTHS.indexOf(month) * 7 + 1, minute: hour * 60 })
const momentOf = (save: Save): Moment => ({ save, now: 0, isCalm: true, lamps: lightAt(save.minute, monthOf(save.day)).lamps, you: { x: 0, y: 0 } })

describe('the sky in the pictures', () => {
  it('changes over the hill when it always has in May, and with the month after that', () => {
    // 1. Set up: half past two, just after each change in May, and the same four times of day in December
    const hours = [14.5, 16.5, 19.5, 21.5]

    // 2. Do one thing: see how far the sky has turned at each
    const skies = (['May', 'December'] as const).map(month => hours.map(hour => [isGold, isDusk, isNight].map(turned => turned({ save: inMonth(month, hour) }))))

    // 3. Check: plain, gold, rose, then night in May, and a whole light further on in December
    expect(skies[0]).toEqual([[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]])
    expect(skies[1]).toEqual([[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 1, 1]])
  })

  it('is dark behind the glass of the works while it is dark outside', () => {
    // 1. Set up: through the day in May, June and December
    const hours = [7, 7.5, 12, 17, 17.5, 19.9, 20]

    // 2. Do one thing: look at the windows at each
    const seen = (['May', 'June', 'December'] as const).map(month => hours.map(hour => windowsAt(inMonth(month, hour))))

    // 3. Check: May as it always was, June later into the evening, and December dark by five
    expect(seen).toEqual([
      ['night', 'day', 'day', 'day', 'dusk', 'dusk', 'night'],
      ['night', 'day', 'day', 'day', 'day', 'dusk', 'dusk'],
      ['night', 'night', 'day', 'night', 'night', 'night', 'night'],
    ])
  })

  it('has the hills outside the tram dark as early as the month says', () => {
    // 1. Set up: the night laid over the hills, at half past six in the evening
    const night = places.tram.sprites.find(({ name }) => name === 'night-sky')!

    // 2. Do one thing: ask whether it is there, month by month
    const dark = MONTHS.filter(month => night.now!(momentOf(inMonth(month, 18.5))) !== null)

    // 3. Check: only from November until February
    expect(dark).toEqual(['November', 'December', 'January', 'February'])
  })

  it('makes the nights on the hill less blue from the minute it is night, and not before', () => {
    // 1. Set up: half past six in the evening on the first day of July and of January
    const saves = (['July', 'January'] as const).map(month => inMonth(month, 18.5))

    // 2. Do one thing: look at the light up there and everywhere else
    const isSame = saves.map((save) => {
      const light = lightAt(save.minute, monthOf(save.day))
      return starlight(save, light).colour.join() === light.colour.join()
    })

    // 3. Check: the same in July, and lighter in January
    expect(isSame).toEqual([true, false])
  })
})
