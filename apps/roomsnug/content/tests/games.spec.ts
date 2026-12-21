import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { describe, expect, it } from 'vitest'
import lostFile from '../games/lost.json' with { type: 'json' }
import roastieFile from '../games/roastie.json' with { type: 'json' }
import soundsFile from '../games/sounds.json' with { type: 'json' }
import { bootContent, gameContent, lostContent, normalContent, roastieContent, soundsContent } from '../src/games'

describe('the last roastie menus', () => {
  const { menus } = gameContent.roastie

  it('have unique ids and no dish twice on one menu', () => {
    expect(new Set(menus.map(menu => menu.id)).size).toBe(menus.length)
    for (const menu of menus)
      expect(new Set(menu.dishes.map(dish => dish.id)).size, menu.id).toBe(menu.dishes.length)
  })

  it('list the best dish first, with a clear winner and a clear booby prize', () => {
    for (const menu of menus) {
      const points = menu.dishes.map(dish => dish.points)
      expect(points, menu.id).toEqual([...points].sort((a, b) => b - a))
      expect(points[0], menu.id).toBeGreaterThan(points[1])
      expect(points[points.length - 1], menu.id).toBeLessThan(points[points.length - 2])
    }
  })

  it('refuses a menu that serves a dish nobody has named', () => {
    const broken = { ...roastieFile, menus: [{ ...roastieFile.menus[0], dishes: [['gravy-boat', 6], ...roastieFile.menus[0].dishes.slice(1)] }, ...roastieFile.menus.slice(1)] }
    expect(() => roastieContent(broken)).toThrow(/gravy-boat/)
  })

  it('refuses the same dish twice on a menu, and two menus with one id, when they load', () => {
    const [first, second] = roastieFile.menus
    const twiceOnOne = { ...roastieFile, menus: [{ ...first, dishes: [first.dishes[0], ...first.dishes.slice(0, -1)] }, ...roastieFile.menus.slice(1)] }
    expect(() => roastieContent(twiceOnOne)).toThrow()
    expect(() => roastieContent({ ...roastieFile, menus: [first, { ...second, id: first.id }, ...roastieFile.menus.slice(2)] })).toThrow()
  })
})

describe('the other decks', () => {
  it('have unique ids', () => {
    for (const ids of [gameContent.wait.distractions.map(card => card.id), gameContent.minute.questions.map(question => question.id)])
      expect(new Set(ids).size).toBe(ids.length)
  })

  it('have a slider a thumb can work for every question', () => {
    for (const question of gameContent.minute.questions)
      expect((question.max - question.min) / question.step, question.id).toBeGreaterThanOrEqual(5)
  })
})

describe('sounds like trouble families', () => {
  const { families } = gameContent.sounds

  it('have enough sounds for twelve players in pairs, each with its own id', () => {
    expect(families.length).toBeGreaterThanOrEqual(15)
    for (const family of families) {
      expect(family.sounds.length, family.id).toBeGreaterThanOrEqual(6)
      expect(new Set(family.sounds.map(sound => sound.id)).size, family.id).toBe(family.sounds.length)
    }
    const ids = families.map(family => family.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('refuses a family with the same sound twice, however it is written, and two families with one id', () => {
    const [first, second] = soundsFile.families
    const others = soundsFile.families.slice(1)
    expect(() => soundsContent({ families: [first, ...others] })).not.toThrow()
    expect(() => soundsContent({ families: [{ ...first, sounds: ['Tick tock', 'Tick-tock', ...first.sounds.slice(2)] }, ...others] })).toThrow()
    expect(() => soundsContent({ families: [first, { ...second, id: first.id }, ...soundsFile.families.slice(2)] })).toThrow()
  })
})

describe('the judged decks', () => {
  it('have plenty of missions and briefs, and refuse a deck with an id twice', () => {
    expect(gameContent.normal.problems.length).toBeGreaterThanOrEqual(40)
    expect(gameContent.normal.missions.length).toBeGreaterThanOrEqual(100)
    expect(gameContent.picture.scenes.length).toBeGreaterThanOrEqual(20)
    expect(gameContent.picture.briefs.length).toBeGreaterThanOrEqual(60)
    const twice = { problems: [{ id: 'a', text: 'Name the pub, please.' }, { id: 'a', text: 'Name the dog, please.' }], missions: gameContent.normal.missions }
    expect(() => normalContent(twice)).toThrow()
  })
})

describe('the boot items', () => {
  it('have items of every pass size and plenty of small ones', () => {
    const sizes = gameContent.boot.items.map(item => item.cells.length)
    for (const size of DEFAULT_CONFIG.boot.passCells)
      expect(sizes.filter(count => count === size).length).toBeGreaterThanOrEqual(5)
    expect(sizes.filter(count => count <= DEFAULT_CONFIG.boot.starterMaxCells).length).toBeGreaterThanOrEqual(8)
  })

  it('refuse a shape in two pieces, one too big for the boot, and one not drawn from the top-left', () => {
    const item = (cells: [number, number][]) => ({ items: [...gameContent.boot.items, { id: 'odd', name: 'Odd thing', cells }] })
    expect(() => bootContent(item([[0, 0], [2, 0]]))).toThrow()
    expect(() => bootContent(item([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]]))).toThrow()
    expect(() => bootContent(item([[1, 1], [2, 1]]))).toThrow()
    expect(bootContent(item([[0, 0], [1, 0]])).items).toHaveLength(gameContent.boot.items.length + 1)
  })
})

describe('the lost property', () => {
  it('has ten families of six lookalikes, enough for a full room', () => {
    const { families } = gameContent.lost
    expect(families).toHaveLength(10)
    expect(families.every(family => family.items.length === 6)).toBe(true)
  })

  it('refuses an item id twice, and too few items for a full room', () => {
    const [first, ...rest] = gameContent.lost.families
    const twice = { families: [{ ...first, items: [...first.items, first.items[0]] }, ...rest] }
    expect(() => lostContent(twice)).toThrow()
    expect(() => lostContent({ families: [first, rest[0]] })).toThrow()
    expect(() => lostContent(lostFile)).not.toThrow()
    expect(() => lostContent({ families: [first, { ...rest[0], id: first.id }, ...rest.slice(1)] })).toThrow()
  })
})
