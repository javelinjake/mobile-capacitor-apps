import type { BenchId, Print, Printer, Save } from '@ld/little-fixing-core'
import type { PrinterLook } from '../art/printer'
import type { Moment, Sprite } from './types'
import { copyKey, finishesLeft, onTheBed, ownPrinters, village } from '@ld/little-fixing-core'
import { paintCat } from '../art/bits'
import { paintFinishes, paintGlowing } from '../art/home/filament'
import { paintNozzle, paintPrinter, PRINT_STAGES } from '../art/printer'
import { paintBench, paintShelf } from '../art/workshop'
import { takeTurns } from './types'

/** How many rows of a print are done. */
const rowsMade = ({ left, takes }: { left: number, takes: number }) => Math.floor((1 - left / takes) * PRINT_STAGES)

/** The icon for a print, in whatever finish it is in. */
const pictureOf = (print?: Print) => print ? copyKey({ item: print.part, finish: print.finish }) : ''

/** Things that turn up in more than one place, so they are drawn once. `x` is the left edge and `feet` the bottom. */

/** One of your printers, for as long as you have that many and they are here. */
export function printerSprites(slot: number, x: number, feet: number, isHere: (save: Save) => boolean = () => true): Sprite[] {
  const at = (save: Save): Printer | undefined => isHere(save) ? ownPrinters(save)[slot] : undefined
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
        return `${kind}/${job ? 'printing' : ready ? 'ready' : 'idle'}/${pictureOf(job ?? ready)}/${job ? rowsMade(job) : ready ? PRINT_STAGES : 0}`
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
        const wide = printer.kind === 'large' ? 34 : 18
        return `${wide}/${Math.abs(takeTurns({ now: now + slot * 0.37, isCalm }, 6, 0.17) - 3) * (printer.kind === 'large' ? 9 : 4)}`
      },
      at: ({ save }) => {
        const printer = at(save)
        const bed = printer?.kind === 'large' ? -16 : -14
        return { x: 0, y: Math.round(bed - (printer?.job ? rowsMade(printer.job) : 0)) }
      },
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
    now: ({ save }) => isHere(save) ? save.shelf.filter(({ bench, printer }) => !bench && !printer).slice(0, 4).map(pictureOf).join('/') : null,
  }
}

/** How tall the shelf is, so its top is where the finishes stand. */
const SHELF_TALL = 36

/** The spools in a finish, along the top of that shelf while there is anything left on them. The one that glows is a light at night. */
export function finishSprites(x: number, feet: number, isHere: (save: Save) => boolean): Sprite[] {
  const row = ({ save }: Moment) => isHere(save) ? finishesLeft(village, save).map(({ id }) => id).join('/') || null : null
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
