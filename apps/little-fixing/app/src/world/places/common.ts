import type { BenchId, Printer, Save } from '@ld/little-fixing-core'
import type { PrinterLook } from '../art/printer'
import type { Moment, Sprite } from './types'
import { finishesLeft, isLumpyNow, isOnTheMill, onTheBed, plateSize, printerAt, printKey, village } from '@ld/little-fixing-core'
import { paintCat } from '../art/bits'
import { LUMPY_BEACH, paintFinishes, paintGlowing } from '../art/home/filament'
import { platefulKey } from '../art/plate/tiny'
import { paintMillWire, paintNozzle, paintPrinter, PRINT_STAGES, RAIL_UP, RAIL_WIDE, railOver, rowsMade } from '../art/printer'
import { paintBench, paintShelf } from '../art/workshop'
import { takeTurns } from './types'

/** Things that turn up in more than one place, so they are drawn once. `x` is the left edge and `feet` the bottom. */

/** What is on the bed of a busy one: the one thing, or everything on the plate. */
function jobKey(save: Save, { kind, job }: Printer): string {
  return job!.plate ? platefulKey(plateSize(village, save, kind === 'large' ? 'large' : 'small'), job!.finish ?? job!.plastic, job!.plate) : printKey(job!)
}

/** One of your printers, for as long as you have that many and they are here. */
export function printerSprites(slot: number, x: number, feet: number, isHere: (save: Save) => boolean = () => true): Sprite[] {
  const at = (save: Save): Printer | undefined => isHere(save) ? printerAt(save, slot) : undefined
  return [
    {
      name: `printer-${slot}`,
      sheet: 'printer',
      x,
      feet,
      looks: (name) => {
        const [kind, look, part, made] = name.split('/') as [Printer['kind'], PrinterLook, string, string]
        return paintPrinter(kind, look, part || null, Number(made))
      },
      now: ({ save }) => {
        const printer = at(save)
        if (!printer)
          return null
        const { kind, job } = printer
        const ready = onTheBed(save, printer)
        return `${kind}/${job ? 'printing' : ready ? 'ready' : 'idle'}/${job ? jobKey(save, printer) : ready ? printKey(ready) : ''}/${job ? rowsMade(job) : ready ? PRINT_STAGES : 0}`
      },
    },
    {
      name: `nozzle-${slot}`,
      sheet: 'nozzle',
      x: x + 4,
      feet: feet + 0.1,
      looks: (name) => {
        const [wide, along] = name.split('/').map(Number)
        return paintNozzle(wide!, along!)
      },
      now: ({ save, now, isCalm }) => {
        const printer = at(save)
        if (!printer?.job)
          return null
        const isLarge = printer.kind === 'large'
        return `${RAIL_WIDE[isLarge ? 'large' : 'small']}/${Math.abs(takeTurns({ now: now + slot * 0.37, isCalm }, 6, 0.17) - 3) * (isLarge ? 9 : 4)}`
      },
      at: ({ save }) => {
        const printer = at(save)
        const bed = RAIL_UP[printer?.kind === 'large' ? 'large' : 'small']
        return { x: 0, y: -bed - (printer?.job ? railOver(jobKey(save, printer), rowsMade(printer.job)) : 0) }
      },
    },
    {
      name: `wire-${slot}`,
      sheet: 'wire',
      x: x + 6,
      feet: feet + 0.2,
      looks: { plugged: paintMillWire },
      now: ({ save }) => isOnTheMill(save, at(save)?.id) ? 'plugged' : null,
      // On the top edge of it, in the middle.
      at: ({ save }) => at(save)?.kind === 'large' ? { x: 8, y: -36 } : { x: 0, y: -24 },
    },
  ]
}

/** The cat is somewhere in every place, and has all of its parts. */
export function catSprite(x: number, feet: number): Sprite {
  const frames = ['curled', 'flicking', 'blinking']
  return {
    name: 'cat',
    x,
    feet,
    looks: Object.fromEntries(frames.map((name, index) => [name, () => paintCat()[index]!])),
    now: ({ now, isCalm }) => frames[isCalm ? 0 : now % 5 < 0.18 ? 2 : takeTurns({ now, isCalm }, 2, 1.4)]!,
  }
}

/** Where finished prints wait, once the printer that made them has moved on to something else. What is on it is on it. 32 wide, two tiles. */
export function shelfSprite(x: number, feet: number, isHere: (save: Save) => boolean = () => true): Sprite {
  return {
    name: 'shelf',
    x,
    feet,
    looks: name => paintShelf(name.split('/').filter(Boolean)),
    now: ({ save }) => isHere(save) ? save.shelf.filter(({ bench, printer }) => !bench && !printer).slice(0, 4).map(printKey).join('/') : null,
  }
}

/** How tall the shelf is, so its top is where the finishes stand. */
const SHELF_TALL = 36

/** The spools in a finish, along the top of that shelf while there is anything left on them. The one that glows is a light at night. */
export function finishSprites(x: number, feet: number, isHere: (save: Save) => boolean): Sprite[] {
  const row = ({ save }: Moment) => isHere(save) ? finishesLeft(village, save).map(({ id }) => isLumpyNow(save, id) ? LUMPY_BEACH : id).join('/') || null : null
  return [
    { name: 'finishes', x, feet: feet + 0.1, looks: paintFinishes, now: row, at: () => ({ x: 0, y: -SHELF_TALL }) },
    { name: 'finishes-glow', isLit: true, x: x - 6, feet: feet + 0.1, looks: paintGlowing, now: moment => row(moment)?.includes('glow') ? row(moment) : null, at: () => ({ x: 0, y: 6 - SHELF_TALL }) },
  ]
}

/** A workbench with somewhere to plug the travelling printer in. It stands there once you have one. 40 wide. */
export function benchSprite(bench: BenchId, x: number, feet: number): Sprite {
  return {
    name: 'bench',
    x,
    feet,
    looks: (name) => {
      const [look, part, made] = name.split('/') as [PrinterLook | 'empty', string, string]
      return paintBench(look, part || null, Number(made))
    },
    now: ({ save }: Moment) => {
      const printer = save.printers.find(({ kind }) => kind === 'travelling')
      const ready = save.shelf.find(print => print.bench === bench)
      if (!printer)
        return 'empty//0'
      if (printer.job?.bench === bench)
        return `printing/${printer.job.part}/${rowsMade(printer.job)}`
      return ready ? `ready/${ready.part}/${PRINT_STAGES}` : printer.job ? 'empty//0' : 'idle//0'
    },
  }
}
