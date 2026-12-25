import type { JarRecord, KeptStarter } from '@ld/mother-dough-core'
import { bringHome, dressHim, FIRST_LOOK, newJar, NO_BAKES } from '@ld/mother-dough-core'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { familyApi } from '@/lib/family/family-api'
import { flushJar, watchJar } from '@/lib/family/jar-copies'
import { signIn } from '@/lib/family/me'
import { game } from '@/lib/save/game'

const BORN = Date.UTC(2026, 11, 26, 9)
const GERALD: KeptStarter = {
  id: 'me',
  name: 'Gerald',
  isNameHidden: false,
  parent: 'priyas',
  generation: 5,
  founder: 'moira',
  born: BORN,
  record: { jar: newJar(BORN, '2026-12-26'), lastFedAt: BORN, feeds: 0, bakes: NO_BAKES, look: FIRST_LOOK, town: null },
}

/** Copies of the jar on their way to the server. Losing one loses a feed; sending an old one last puts him back a day. */
describe('copies of the jar', () => {
  const sent: JarRecord[] = []
  let answer: () => Promise<void> = async () => {}
  vi.spyOn(familyApi, 'keepJar').mockImplementation((record) => {
    sent.push(record)
    return answer()
  })
  const wear = (look: 'red' | 'blue' | 'green') => game.change(save => dressHim(save, look))
  const looks = () => sent.map(({ look }) => look)

  beforeAll(async () => {
    await game.load()
    await signIn()
    watchJar()
  })

  beforeEach(() => {
    sent.length = 0
    answer = async () => {}
  })

  it('sends nothing for the one the server has just given', async () => {
    game.change(save => bringHome(save, GERALD))
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(sent).toEqual([])
  })

  it('sends one when he changes', async () => {
    wear('red')
    await vi.waitFor(() => expect(looks()).toEqual(['red']))
  })

  it('sends only the newest once there is signal again', async () => {
    answer = () => Promise.reject(new TypeError('Failed to fetch'))
    wear('green')
    await vi.waitFor(() => expect(sent.length).toBeGreaterThan(0))
    wear('blue')
    wear('red')
    await new Promise(resolve => setTimeout(resolve, 50))
    sent.length = 0
    answer = async () => {}
    flushJar()
    await vi.waitFor(() => expect(looks()).toEqual(['red']))
  })

  it('ends on the newest when he changes while one is on its way', async () => {
    let arrive = () => {}
    answer = () => new Promise(resolve => arrive = resolve)
    wear('blue')
    await vi.waitFor(() => expect(looks()).toEqual(['blue']))
    answer = async () => {}
    wear('green')
    arrive()
    await vi.waitFor(() => expect(looks().at(-1)).toBe('green'))
  })
})
