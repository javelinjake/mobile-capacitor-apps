import type { BootState, BootView } from '../src'
import { firstFit, rotate } from '@ld/utils/grid/shapes'
import { describe, expect, it } from 'vitest'
import { cellsAt, DEFAULT_CONFIG, judgeBoots, packerOf, RoomError, takenIn, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG
const { grid, lidRow } = config.boot

function start(count: number) {
  const table = new Table(count)
  table.send(0, { t: 'host.start', game: 'boot' })
  table.wait(config.room.introMs)
  return table
}

const jobOf = (table: Table, playerId: string) => (viewFor(table.room, playerId, config).game as BootView).yourJob

/** The lowest spot the player's item fits, the way round it comes. */
function spotFor(table: Table, playerId: string) {
  const job = jobOf(table, playerId)!
  const boot = table.boot.boots.find(entry => entry.id === job.bootId)!
  const spot = firstFit(job.item.cells, grid, takenIn(boot, table.boot))!
  return { t: 'boot.place' as const, pass: table.boot.pass, bootId: job.bootId, rotation: 0, ...spot }
}

function placeAll(table: Table) {
  for (const id of [...table.boot.players])
    table.send(id, spotFor(table, id))
}

describe('it\'ll fit in the boot', () => {
  it('starts every boot with two small things below the lid, and hands each player the next boot along', () => {
    const table = start(3)
    expect(table.boot.phase).toBe('pack')
    for (const boot of table.boot.boots) {
      expect(boot.packed).toHaveLength(config.boot.starters)
      for (const item of boot.packed) {
        const cells = cellsAt(table.boot.items.find(entry => entry.id === item.itemId)!.cells, item.position)
        expect(cells.every(([, y]) => y >= lidRow)).toBe(true)
      }
    }
    expect(jobOf(table, 'p0')).toMatchObject({ bootId: 'boot-0' })
    expect(jobOf(table, 'p0')!.item.cells).toHaveLength(config.boot.passCells[0])
    placeAll(table)
    expect(table.boot.pass).toBe(1)
    // The boots move one along: p0 now packs the last player's boot.
    expect(jobOf(table, 'p0')).toMatchObject({ bootId: 'boot-2' })
    expect(packerOf(table.boot, 2, 1)).toBe('p0')
  })

  it('refuses an item that overlaps, leaves the boot, goes in someone else\'s boot, or comes twice', () => {
    const table = start(2)
    const place = spotFor(table, 'p0')
    const boot = table.boot.boots[0]
    const starter = boot.packed[0].position
    expect(() => table.send(0, { ...place, x: starter.x, y: starter.y })).toThrow(RoomError)
    expect(() => table.send(0, { ...place, x: grid.width, y: 0 })).toThrow(RoomError)
    expect(() => table.send(0, { ...place, bootId: 'boot-1' })).toThrow(RoomError)
    expect(() => table.send(0, { ...place, pass: 1 })).toThrow(RoomError)
    table.send(0, place)
    expect(() => table.send(0, place)).toThrow(RoomError)
    expect(jobOf(table, 'p0')).toBeNull()
  })

  it('takes a placement turned round', () => {
    const table = start(2)
    const job = jobOf(table, 'p1')!
    const turned = rotate(job.item.cells, 1)
    const spot = firstFit(turned, grid, takenIn(table.boot.boots[1], table.boot))!
    table.send(1, { t: 'boot.place', pass: 0, bootId: job.bootId, rotation: 1, ...spot })
    expect(table.boot.boots[1].packed.at(-1)).toMatchObject({ packedBy: 'p1', pass: 0, position: { ...spot, rotation: 1 } })
  })

  it('waits briefly for late phones, then leaves anything not placed on the drive', () => {
    const table = start(3)
    table.send(0, spotFor(table, 'p0'))
    table.wait(config.boot.placeMs)
    expect(table.boot.pass).toBe(0)
    table.wait(config.boot.placeGraceMs)
    expect(table.boot.pass).toBe(1)
    expect(table.boot.boots[1].dropped).toEqual([{ itemId: table.boot.handed[0][1], packedBy: 'p1', pass: 0 }])
    expect(table.boot.boots[0].dropped).toEqual([])
  })

  it('does not wait for a packer who has gone away', () => {
    const table = start(3)
    table.apply({ t: 'gone', playerId: 'p2' })
    table.send(0, spotFor(table, 'p0'))
    table.send(1, spotFor(table, 'p1'))
    expect(table.boot.pass).toBe(1)
  })

  it('scores items below the lid, and a bonus to everyone who packed a boot that shuts', () => {
    const items = [
      { id: 'box', name: 'Box', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] as [number, number][] },
      { id: 'pole', name: 'Pole', cells: [[0, 0], [0, 1], [0, 2]] as [number, number][] },
    ]
    const state: Pick<BootState, 'boots' | 'players' | 'items'> = {
      players: ['a', 'b'],
      items,
      boots: [
        // Shuts: both items are inside.
        { id: 'boot-0', ownerId: 'a', dropped: [], packed: [
          { itemId: 'box', packedBy: 'a', pass: 0, position: { x: 0, y: 4, rotation: 0 } },
          { itemId: 'pole', packedBy: 'b', pass: 1, position: { x: 4, y: 3, rotation: 0 } },
        ] },
        // Does not shut: the pole stands up through the lid.
        { id: 'boot-1', ownerId: 'b', dropped: [], packed: [
          { itemId: 'box', packedBy: 'b', pass: 0, position: { x: 0, y: 4, rotation: 0 } },
          { itemId: 'pole', packedBy: 'a', pass: 1, position: { x: 4, y: 1, rotation: 0 } },
        ] },
      ],
    }
    const { verdicts, below } = judgeBoots(state, { config })
    const { itemPoints, shutPoints } = config.boot
    expect(verdicts.map(verdict => verdict.shut)).toEqual([true, false])
    expect(verdicts[0].gained).toEqual({ a: itemPoints + shutPoints, b: itemPoints + shutPoints })
    expect(verdicts[1].gained).toEqual({ b: itemPoints })
    expect(below).toEqual({ a: 1, b: 2 })

    // Leaving the pole on the drive is no way out: the boot only shuts with everything in it.
    const left = { ...state, boots: [{ ...state.boots[1], dropped: [{ itemId: 'pole', packedBy: 'a', pass: 1 }], packed: state.boots[1].packed.slice(0, 1) }] }
    const [verdict] = judgeBoots(left, { config }).verdicts
    expect(verdict.shut).toBe(false)
    expect(verdict.gained).toEqual({ b: itemPoints })
  })

  it('plays three passes, shows each boot shutting in turn, and ranks the room', () => {
    const table = start(3)
    for (let pass = 0; pass < config.boot.passCells.length; pass++) {
      expect(table.boot.pass).toBe(pass)
      for (const id of table.boot.players) {
        if (jobOf(table, id) && firstFit(jobOf(table, id)!.item.cells, grid, takenIn(table.boot.boots.find(boot => boot.id === jobOf(table, id)!.bootId)!, table.boot)))
          table.send(id, spotFor(table, id))
      }
      if (table.boot.phase === 'pack' && table.boot.pass === pass)
        table.wait(config.boot.placeMs + config.boot.placeGraceMs)
    }
    expect(table.boot.phase).toBe('reveal')
    const shown = (viewFor(table.room, 'p1', config).game as BootView).verdicts
    expect(shown).toHaveLength(1)
    table.send(0, { t: 'host.next' })
    expect(table.boot.revealIndex).toBe(1)
    table.wait(config.boot.revealMs)
    table.wait(config.boot.revealMs)
    expect(table.boot.phase).toBe('results')
    const view = viewFor(table.room, 'p1', config).game as BootView
    expect(view.verdicts).toHaveLength(3)
    expect(view.ranking[0].rank).toBe(1)
    expect(view.scores).toEqual(table.boot.scores)
    // Every item handed out was either packed or left on the drive.
    const passItems = table.boot.boots.flatMap(boot => [...boot.packed.filter(item => item.pass !== null), ...boot.dropped])
    expect(passItems).toHaveLength(3 * config.boot.passCells.length)
  })
})
