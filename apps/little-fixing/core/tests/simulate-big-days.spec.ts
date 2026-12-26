import { describe, expect, it } from 'vitest'
import { village } from '../src'
import { newSave } from '../src/rules/save'
import { atTheEnd, CARELESS, KINDS, LAZY, placeOn, playThrough, roughWalks } from '../src/simulate'

const walk = roughWalks(village)
const [everything, onlyTheStory] = [KINDS[0]!, KINDS[1]!]

describe('the big days, to the players in the tables', () => {
  it('are gone to by whoever does more than the story needs, well by the neat ones and badly by the lazy ones', () => {
    // 1. Set up: four kinds of player, and the first two weeks
    const kinds = [everything, CARELESS, LAZY, onlyTheStory]

    // 2. Do one thing: play as far as the Sunday after the Long Table
    const went = kinds.map(kind => playThrough(village, walk, kind, 3, 14).save.bigDays)

    // 3. Check: both of them, the best and the middling and the worst way, and nothing at all for somebody in a hurry
    expect(went.map(days => [days['mending-morning']?.went, days['long-table']?.went])).toEqual([['all', 'gravy'], ['half', 'spilt'], ['few', 'left'], [undefined, undefined]])
  })

  it('are somewhere on the maps to walk to', () => {
    // 1. Set up: everything mended
    const end = atTheEnd(village, newSave(1))

    // 2. Do one thing: find both of them
    const places = ['big-mending-morning', 'big-long-table'].map(spot => placeOn(village, end, spot as `big-${string}`)?.room)

    // 3. Check: outside the café, and on the quay
    expect(places).toEqual(['street', 'harbour'])
  })
})
