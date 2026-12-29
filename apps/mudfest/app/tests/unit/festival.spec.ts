import type { SnapshotStorage } from '@ld/offline'
import { churn, STEP, TROUBLES } from '@ld/mudfest-core'
import { describe, expect, it } from 'vitest'
import { Festival } from '@/lib/game/festival'
import { createSaveStore } from '@/lib/game/store'

function memoryStorage(): SnapshotStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    get: async key => data.get(key) ?? null,
    set: async (key, value) => {
      data.set(key, value)
    },
    remove: async (key) => {
      data.delete(key)
    },
  }
}

async function open({ storage = memoryStorage(), stopForSigns = false } = {}) {
  const festival = new Festival({ store: createSaveStore(storage), newSeed: () => 7, stopForSigns: () => stopForSigns })
  await festival.boot()
  /** Goes on for so many seconds the way the screen does, a frame at a time. */
  const watch = (seconds: number) => {
    for (let ms = 0; ms < seconds * 1000; ms += 1000 / 30)
      festival.frame(1000 / 30, () => {})
  }
  return { festival, storage, watch, view: festival.getView, weekend: () => festival.getView().weekend! }
}

async function live(options?: Parameters<typeof open>[0]) {
  const game = await open(options)
  game.festival.play()
  game.festival.book()
  game.festival.openGates()
  return game
}

describe('from the title to the gates', () => {
  it('books, builds and opens, one screen after the other', async () => {
    const { festival, view, weekend } = await open()
    expect(view().place).toBe('home')
    festival.play()
    expect(view().place).toBe('book')
    festival.pick(2, 1)
    festival.book()
    expect(view().place).toBe('build')
    expect(weekend().bill[2]).toBe(weekend().offers[2]![1])
    festival.setTool('chips')
    const money = weekend().money
    expect(festival.place(12, 9)).toBe(true)
    expect(weekend().money).toBe(money - 600)
    festival.openGates()
    expect(view().place).toBe('live')
  })

  // Changing your mind before the gates open costs nothing.
  it('gives all the money back for something sent back the same day', async () => {
    const { festival, weekend } = await open()
    festival.play()
    festival.book()
    const money = weekend().money
    festival.setTool('slide')
    festival.place(12, 9)
    expect(festival.takeBack(12, 9)).toBe(true)
    expect(weekend().money).toBe(money)
    expect(festival.takeBack(3, 10)).toBe(false)
  })

  it('says why something will not go down', async () => {
    const { festival, view, weekend } = await open()
    festival.play()
    festival.book()
    expect(festival.place(7, 1)).toBe(false)
    expect(view().note).toBe('It won’t fit there')
    weekend().money = 10
    festival.place(12, 9)
    expect(view().note).toBe('You can’t afford that')
  })
})

describe('time', () => {
  it('goes at the pace of the clock, and twice that when asked', async () => {
    const { festival, watch, weekend } = await live()
    watch(4)
    const after = weekend().t
    expect(after).toBeGreaterThan(3.8)
    expect(after).toBeLessThan(4.2)
    festival.setFast(true)
    watch(4)
    expect(weekend().t - after).toBeGreaterThan(7.6)
  })

  it('stands still while paused, under a sheet, at home and in the background', async () => {
    const { festival, watch, weekend } = await live()
    const stops: [() => void, () => void][] = [
      [() => festival.setPaused(true), () => festival.setPaused(false)],
      [() => festival.cover(true), () => festival.cover(false)],
      [() => festival.goHome(), () => {
        festival.play()
        festival.setPaused(false)
      }],
      [() => void festival.pause(), () => {
        festival.resume()
        festival.setPaused(false)
      }],
    ]
    for (const [stop, start] of stops) {
      watch(1)
      const { t } = weekend()
      stop()
      watch(3)
      expect(weekend().t).toBe(t)
      start()
    }
    const { t } = weekend()
    watch(1)
    expect(weekend().t).toBeGreaterThan(t)
  })

  it('stops for a trouble until it is answered, and says how that went', async () => {
    const { festival, watch, view, weekend } = await live()
    festival.skip(200)
    expect(weekend().asking).toBeGreaterThanOrEqual(0)
    const { t } = weekend()
    watch(2)
    expect(weekend().t).toBe(t)
    expect(TROUBLES[weekend().asking]!.ways).toHaveLength(2)
    festival.answer(0)
    expect(weekend().asking).toBe(-1)
    expect(view().note).not.toBe('')
  })

  // For anybody who finds it all a bit quick: the setting that stops the clock whenever a yellow sign goes up.
  it('stops for every sign if you asked it to, and starts again when a crew goes', async () => {
    const { festival, watch, view, weekend } = await live({ stopForSigns: true })
    weekend().stalls.find(({ type }) => type === 'loos')!.uses = 21
    watch(25)
    expect(view().paused).toBe(true)
    expect(weekend().jobs.some(({ sent }) => !sent)).toBe(true)
    expect(festival.sendCrew()).toBe(true)
    expect(view().paused).toBe(false)
  })
})

describe('mud', () => {
  it('tells whoever is listening when somebody pops out, and remembers you know how', async () => {
    const { festival, view, weekend } = await live()
    const heard: string[] = []
    festival.watch(({ kind }) => heard.push(kind))
    for (let i = 0; i < 40 && !weekend().people.some(({ stuck }) => stuck > 0); i++)
      festival.skip(1)
    const stuck = weekend().people.find(person => person.stuck > 0)!
    expect(festival.pull(stuck.id)).toBe(true)
    expect(heard).toContain('pop')
    expect(view().career.learned).toContain('pull')
  })

  it('sends the tractor along a line, but not with a trouble waiting', async () => {
    const { festival, weekend } = await live()
    churn(weekend(), 3, 13, 10, 14, 0.9)
    const line = [[11, 13.5], [7, 13.5], [0.2, 13.5]] as const
    weekend().asking = 0
    expect(festival.drive(line, 'hedge')).toBe(false)
    weekend().asking = -1
    expect(festival.drive(line, 'hedge')).toBe(true)
    expect(weekend().tractor.path.length).toBeGreaterThan(0)
  })
})

describe('the save', () => {
  it('comes back to the same moment, paused', async () => {
    const first = await live()
    first.watch(6)
    await first.festival.pause()
    const { t } = first.weekend()
    const second = await open({ storage: first.storage })
    expect(second.view().place).toBe('home')
    second.festival.play()
    expect(second.view()).toMatchObject({ place: 'live', paused: true })
    expect(second.weekend().t).toBeCloseTo(t, 2)
    expect(second.weekend().people.filter(person => person.in)).toHaveLength(first.weekend().people.filter(person => person.in).length)
  })

  // Two copies are kept, a newer and an older, so one bad write does not lose a weekend.
  it('says so when neither copy can be read, and starts clean when told to', async () => {
    const storage = memoryStorage()
    const first = await open({ storage })
    first.festival.play()
    await first.festival.pause()
    for (const key of storage.data.keys())
      storage.data.set(key, '{"broken')
    const second = await open({ storage })
    expect(second.view().status).toBe('corrupt')
    await second.festival.reset()
    expect(second.view()).toMatchObject({ status: 'ready', place: 'home', weekend: null })
  })
})

describe('the end of the day', () => {
  it('goes to the stars, then on to Saturday with more mud and more money', async () => {
    const { festival, view, weekend } = await live()
    for (let i = 0; i < 60 && view().place === 'live'; i++) {
      if (weekend().asking >= 0)
        festival.answer(0)
      festival.skip(20 * STEP * 30)
    }
    expect(view().place).toBe('night')
    expect(weekend().results).toHaveLength(1)
    const { money } = weekend()
    festival.nextDay()
    expect(view().place).toBe('book')
    expect(weekend().day).toBe(1)
    expect(weekend().money).toBeGreaterThan(money)
  })
})
